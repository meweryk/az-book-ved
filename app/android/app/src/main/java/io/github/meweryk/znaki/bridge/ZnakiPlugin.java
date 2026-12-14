package io.github.meweryk.znaki.bridge;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.provider.AlarmClock;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

import io.github.meweryk.znaki.BuildConfig;
import io.github.meweryk.znaki.clock.ClockData;
import io.github.meweryk.znaki.clock.ClockWidget;

/**
 * Мост сайта к Android (window.Capacitor.Plugins.Znaki):
 * setClock — пояс и начало суток для виджета (из настроек календаря);
 * pinWidget — поставить виджет часов на главный экран;
 * setAlarm — системный будильник (часы телефона) на час:минуту с подписью часа Круголѣта;
 * launchTarget — открыто ли приложение колокольчиком виджета (тогда сайт показывает панель будильника);
 * openUrl — открыть веб-версию сайта во внешнем браузере (только https://meweryk.github.io/);
 * saveFile — сохранить экспорт (CSV, резервную копию) в «Загрузки/Книга знаков» и предложить «Поделиться».
 */
@CapacitorPlugin(name = "Znaki")
public class ZnakiPlugin extends Plugin {
    private static final String FOLDER = "Книга знаков";
    private static final int MAX_FILE = 32 * 1024 * 1024;

    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("versionName", BuildConfig.VERSION_NAME);
        r.put("versionCode", BuildConfig.VERSION_CODE);
        r.put("canPinWidget", canPin());
        call.resolve(r);
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://meweryk.github.io/")) {
            call.reject("bad url");
            return;
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("no browser", e);
        }
    }

    @PluginMethod
    public void setClock(PluginCall call) {
        Double off = call.getDouble("utcOffset");
        Integer start = call.getInt("dayStartMin");
        double o = off == null || off.isNaN() ? ClockData.DEFAULT_OFFSET : Math.max(-12, Math.min(14, off));
        int s = start == null ? ClockData.DEFAULT_DAY_START : Math.max(0, Math.min(1439, start));
        ClockData.save(getContext(), o, s);
        ClockWidget.updateAll(getContext());
        call.resolve();
    }

    /** Что открыть при запуске: "alarm" — если нажали колокольчик на виджете (один раз) */
    private static volatile String pendingTarget = null;

    public static void setPendingTarget(String target) { pendingTarget = target; }

    @PluginMethod
    public void launchTarget(PluginCall call) {
        JSObject r = new JSObject();
        r.put("target", pendingTarget);
        pendingTarget = null;
        call.resolve(r);
    }

    @PluginMethod
    public void setAlarm(PluginCall call) {
        Integer h = call.getInt("hour"), m = call.getInt("minutes");
        if (h == null || m == null || h < 0 || h > 23 || m < 0 || m > 59) { call.reject("Неверное время"); return; }
        String msg = call.getString("message", "");
        if (msg.length() > 120) msg = msg.substring(0, 120);
        Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
        i.putExtra(AlarmClock.EXTRA_HOUR, h);
        i.putExtra(AlarmClock.EXTRA_MINUTES, m);
        i.putExtra(AlarmClock.EXTRA_MESSAGE, msg);
        i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            if (getActivity() != null) getActivity().startActivity(i);
            else getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("На телефоне нет приложения «Часы», которое принимает будильники");
        }
    }

    private boolean canPin() {
        if (Build.VERSION.SDK_INT < 26) return false;
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        return m != null && m.isRequestPinAppWidgetSupported();
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        JSObject r = new JSObject();
        if (!canPin()) { r.put("pinned", false); call.resolve(r); return; }
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        boolean ok = m.requestPinAppWidget(new ComponentName(getContext(), ClockWidget.class), null, null);
        r.put("pinned", ok);
        call.resolve(r);
    }

    /** Только имя файла, без папок; расширения — json и csv */
    static String safeName(String name) {
        if (name == null) return null;
        String n = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "").replaceAll("^\\.+", "").trim();
        if (n.length() > 100) n = n.substring(n.length() - 100);
        String low = n.toLowerCase();
        return low.endsWith(".json") || low.endsWith(".csv") ? n : null;
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String name = safeName(call.getString("name"));
        String text = call.getString("text");
        if (name == null) { call.reject("Недопустимое имя файла"); return; }
        if (text == null || text.length() > MAX_FILE) { call.reject("Нет данных или файл слишком большой"); return; }
        String mime = name.toLowerCase().endsWith(".csv") ? "text/csv" : "application/json";
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        Uri uri;
        String where;
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/" + FOLDER);
                uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new IllegalStateException("MediaStore");
                try (OutputStream os = cr.openOutputStream(uri)) {
                    if (os == null) throw new IllegalStateException("stream");
                    os.write(data);
                } catch (Exception e) {
                    cr.delete(uri, null, null);
                    throw e;
                }
                where = "Загрузки/" + FOLDER + "/" + name;
            } else {
                // Android 7–9: папка приложения (разрешение на всю память не просим)
                File dir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), FOLDER);
                if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("mkdirs");
                File f = new File(dir, name);
                if (!f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator)) throw new SecurityException("path");
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(data); }
                uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
                where = f.getAbsolutePath();
            }
        } catch (Exception e) {
            call.reject("Не удалось сохранить файл: " + e.getMessage());
            return;
        }
        if (Boolean.TRUE.equals(call.getBoolean("share", false)) && getActivity() != null) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(send, name);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try { getActivity().startActivity(chooser); } catch (Exception ignored) {}
        }
        JSObject r = new JSObject();
        r.put("where", where);
        call.resolve(r);
    }
}
