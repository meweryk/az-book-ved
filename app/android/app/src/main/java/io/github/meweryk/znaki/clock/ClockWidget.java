package io.github.meweryk.znaki.clock;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.widget.RemoteViews;

import io.github.meweryk.znaki.MainActivity;
import io.github.meweryk.znaki.R;

/**
 * Виджет «Часы Круголѣта» на главном экране.
 * Картинка перерисовывается в начале каждой части часа (37,5 с), пока экран включён:
 * будильник без пробуждения (RTC), поэтому при выключенном экране батарея не тратится,
 * а при включении часы сразу догоняют время. Нажатие открывает приложение.
 */
public class ClockWidget extends AppWidgetProvider {
    public static final String ACTION_TICK = "io.github.meweryk.znaki.CLOCK_TICK";
    /** Что открыть в приложении: "alarm" — панель будильника (колокольчик в углу виджета) */
    public static final String EXTRA_TARGET = "zn_target";
    private static final int SIZE = 720;

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        updateAll(ctx);
    }

    @Override
    public void onEnabled(Context ctx) {
        updateAll(ctx);
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(tickIntent(ctx));
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (ACTION_TICK.equals(a)
            || Intent.ACTION_TIME_CHANGED.equals(a)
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

    /** Перерисовать все виджеты и завести будильник на следующую часть часа */
    public static void updateAll(Context ctx) {
        int[] ids = ids(ctx);
        if (ids == null || ids.length == 0) return;
        double off = ClockData.utcOffset(ctx);
        int start = ClockData.dayStartMin(ctx);
        long now = System.currentTimeMillis();
        KrugoletTime s = KrugoletTime.at(now, off, start);
        // Ближайший будильник телефона (любого приложения «Часы») — метка на круге часов, если он в ближайшие сутки
        KrugoletTime alarm = null;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        AlarmManager.AlarmClockInfo next = am == null ? null : am.getNextAlarmClock();
        if (next != null && next.getTriggerTime() > now && next.getTriggerTime() - now < 86400000L) {
            alarm = KrugoletTime.at(next.getTriggerTime(), off, start);
        }
        Bitmap bmp = ClockRenderer.render(s, alarm, ClockData.get(ctx), SIZE);

        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_clock);
        try {
            rv.setImageViewUri(R.id.widget_clock_image, WidgetImageProvider.publish(ctx, bmp));
        } catch (Exception e) {
            // Запасной путь: картинка поменьше прямо в RemoteViews
            rv.setImageViewBitmap(R.id.widget_clock_image, Bitmap.createScaledBitmap(bmp, 300, 300, true));
        }
        bmp.recycle();
        rv.setContentDescription(R.id.widget_clock_image,
            ClockData.get(ctx).hourName(s.hour - 1) + " " + s.hourParts() + ", " + s.day + " " + ClockData.get(ctx).month(s.monthIdx));
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        rv.setOnClickPendingIntent(R.id.widget_clock_image,
            PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        Intent bell = new Intent(ctx, MainActivity.class).putExtra(EXTRA_TARGET, "alarm");
        bell.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        rv.setOnClickPendingIntent(R.id.widget_clock_bell,
            PendingIntent.getActivity(ctx, 2, bell, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        AppWidgetManager.getInstance(ctx).updateAppWidget(ids, rv);

        schedule(ctx, now + KrugoletTime.msToNextPart(now, off, start));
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
                am.setWindow(AlarmManager.RTC, at, 5000, pi);
            }
        } catch (SecurityException e) {
            am.setWindow(AlarmManager.RTC, at, 5000, pi);
        }
    }
}
