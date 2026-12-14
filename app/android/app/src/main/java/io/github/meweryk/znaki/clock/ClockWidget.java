package io.github.meweryk.znaki.clock;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.widget.RemoteViews;

import io.github.meweryk.znaki.MainActivity;
import io.github.meweryk.znaki.R;

/**
 * Виджет «Часы Круголѣта» на главном экране.
 * Циферблат (кольца, числа, центр) перерисовывается в начале каждой части часа (37,5 с),
 * золотая стрелка — прозрачной картинкой каждые 5 с, красную плавно вращает сам рабочий стол
 * (анимация ProgressBar, см. app/scripts/gen-widget-hands.mjs), приложение лишь сверяет её раз в 15 с.
 * Будильник без пробуждения (RTC): при выключенном экране ничего не считается и батарея не тратится,
 * при включении часы сразу догоняют время.
 * Нажатие на часы открывает приложение, колокольчик в углу — панель будильника.
 */
public class ClockWidget extends AppWidgetProvider {
    public static final String ACTION_TICK = "io.github.meweryk.znaki.CLOCK_TICK";
    /** Что открыть в приложении: "alarm" — панель будильника (колокольчик в углу виджета) */
    public static final String EXTRA_TARGET = "zn_target";
    private static final int DIAL_SIZE = 900;
    private static final int HANDS_SIZE = 600;

    /** Когда красную стрелку последний раз выставляли заново (её крутит рабочий стол, иногда сверяем) */
    private static long lastSecSync = 0;
    private static final long SEC_RESYNC_MS = 15000;

    /** Что сейчас нарисовано на циферблате; пока не изменилось — обновляется только золотая стрелка */
    private static String lastDialKey = null;
    private static android.net.Uri lastDialUri = null;

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        updateAll(ctx);
    }

    @Override
    public void onEnabled(Context ctx) {
        updateAll(ctx);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle options) {
        updateAll(ctx);
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(tickIntent(ctx));
        lastDialKey = null;
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (ACTION_TICK.equals(a)) {
            tick(ctx);
            return;
        }
        if (Intent.ACTION_TIME_CHANGED.equals(a)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(a)
            || Intent.ACTION_BOOT_COMPLETED.equals(a)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
            || AlarmManager.ACTION_NEXT_ALARM_CLOCK_CHANGED.equals(a)) {
            updateAll(ctx);
            return;
        }
        super.onReceive(ctx, intent);
    }

    private static int[] ids(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        return mgr.getAppWidgetIds(new ComponentName(ctx, ClockWidget.class));
    }

    /** Полное обновление: циферблат, стрелки, нажатия, квадратная область под часы */
    public static void updateAll(Context ctx) {
        lastDialKey = null;
        tick(ctx);
    }

    private static void tick(Context ctx) {
        int[] ids = ids(ctx);
        if (ids == null || ids.length == 0) return;
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        double off = ClockData.utcOffset(ctx);
        int start = ClockData.dayStartMin(ctx);
        long now = System.currentTimeMillis();
        KrugoletTime s = KrugoletTime.at(now, off, start);

        // Ближайший будильник телефона (любого приложения «Часы») — метка на круге, если он в ближайшие сутки
        KrugoletTime alarm = null;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        AlarmManager.AlarmClockInfo next = am == null ? null : am.getNextAlarmClock();
        if (next != null && next.getTriggerTime() > now && next.getTriggerTime() - now < 86400000L) {
            alarm = KrugoletTime.at(next.getTriggerTime(), off, start);
        }
        String dialKey = s.dayNumber + "|" + s.hour + "|" + s.part + "|" + (alarm == null ? "" : alarm.hourParts());

        Bitmap hands = ClockRenderer.renderHands(s, HANDS_SIZE);
        android.net.Uri handsUri;
        try {
            handsUri = WidgetImageProvider.publish(ctx, hands, true);
        } catch (Exception e) {
            handsUri = null;
        }
        hands.recycle();

        boolean resync = now - lastSecSync >= SEC_RESYNC_MS;
        if (dialKey.equals(lastDialKey) && lastDialUri != null && handsUri != null) {
            // Только стрелки: остальное на виджете не трогаем
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_clock);
            rv.setImageViewUri(R.id.widget_clock_hands, handsUri);
            if (resync) putSecHand(ctx, rv, s);
            mgr.partiallyUpdateAppWidget(ids, rv);
        } else {
            Bitmap dial = ClockRenderer.render(s, alarm, ClockData.get(ctx), DIAL_SIZE);
            android.net.Uri dialUri = null;
            try {
                dialUri = WidgetImageProvider.publish(ctx, dial, false);
            } catch (Exception ignored) { }
            String desc = ClockData.get(ctx).hourName(s.hour - 1) + " " + s.hourParts() + ", " + s.day + " " + ClockData.get(ctx).month(s.monthIdx);
            for (int id : ids) {
                RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_clock);
                if (dialUri != null) rv.setImageViewUri(R.id.widget_clock_image, dialUri);
                else rv.setImageViewBitmap(R.id.widget_clock_image, Bitmap.createScaledBitmap(dial, 300, 300, true));
                if (handsUri != null) rv.setImageViewUri(R.id.widget_clock_hands, handsUri);
                rv.setContentDescription(R.id.widget_clock_image, desc);
                putSecHand(ctx, rv, s);
                squarePadding(ctx, mgr, id, rv);
                Intent open = new Intent(ctx, MainActivity.class);
                open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                rv.setOnClickPendingIntent(R.id.widget_clock_image,
                    PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
                Intent bell = new Intent(ctx, MainActivity.class).putExtra(EXTRA_TARGET, "alarm");
                bell.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                rv.setOnClickPendingIntent(R.id.widget_clock_bell,
                    PendingIntent.getActivity(ctx, 2, bell, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
                mgr.updateAppWidget(id, rv);
            }
            dial.recycle();
            lastDialKey = dialUri != null ? dialKey : null;
            lastDialUri = dialUri;
        }

        // Красную стрелку крутит рабочий стол сам, приложению достаточно изредка сверять её и двигать
        // золотую: при включённом экране — каждые 5 с, при выключенном — каждые 30 с (если телефон спит,
        // будильник RTC сработает сразу при включении экрана)
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        boolean on = pm == null || pm.isInteractive();
        long wait = on ? 5000 : 30000;
        schedule(ctx, now + wait);
    }

    /**
     * Красная стрелка (ход внутри части): вставляем заново вариант, повёрнутый ближе всего к текущему углу.
     * Дальше её плавно, без участия приложения, вращает рабочий стол (оборот за 37,5 с).
     */
    private static void putSecHand(Context ctx, RemoteViews rv, KrugoletTime s) {
        int n = SecPhases.LAYOUTS.length;
        // +0,15 с — пока рабочий стол получит и покажет обновление
        double inPart = (s.secInDay % KrugoletTime.HOUR_SEC + 0.15) % KrugoletTime.PART_SEC;
        int k = (int) Math.round(inPart / KrugoletTime.PART_SEC * n) % n;
        rv.removeAllViews(R.id.widget_sec_box);
        rv.addView(R.id.widget_sec_box, new RemoteViews(ctx.getPackageName(), SecPhases.LAYOUTS[k]));
        lastSecSync = System.currentTimeMillis();
    }

    /**
     * Часы — круг, а ячейки виджета бывают прямоугольными: оставляем по краям поля так,
     * чтобы область стала квадратной. Тогда колокольчик стоит в углу у самого круга.
     */
    private static void squarePadding(Context ctx, AppWidgetManager mgr, int id, RemoteViews rv) {
        Bundle o = mgr.getAppWidgetOptions(id);
        if (o == null) return;
        boolean land = ctx.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        int w = land ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH) : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int h = land ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        if (w <= 0 || h <= 0) return;
        float d = ctx.getResources().getDisplayMetrics().density;
        int padX = w > h ? Math.round((w - h) / 2f * d) : 0;
        int padY = h > w ? Math.round((h - w) / 2f * d) : 0;
        int base = Math.round(2 * d);
        rv.setViewPadding(R.id.widget_clock_root, base + padX, base + padY, base + padX, base + padY);
    }

    private static PendingIntent tickIntent(Context ctx) {
        Intent i = new Intent(ctx, ClockWidget.class).setAction(ACTION_TICK);
        return PendingIntent.getBroadcast(ctx, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void schedule(Context ctx, long at) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = tickIntent(ctx);
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setExact(AlarmManager.RTC, at, pi);
            } else {
                am.setWindow(AlarmManager.RTC, at, 1000, pi);
            }
        } catch (SecurityException e) {
            am.setWindow(AlarmManager.RTC, at, 1000, pi);
        }
    }
}
