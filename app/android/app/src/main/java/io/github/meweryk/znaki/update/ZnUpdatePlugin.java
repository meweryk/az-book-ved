package io.github.meweryk.znaki.update;

import android.content.Intent;
import android.net.Uri;


import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.net.ssl.HttpsURLConnection;

import io.github.meweryk.znaki.BuildConfig;

/**
 * Обновление внутри приложения (window.Capacitor.Plugins.ZnUpdate):
 * check() — узнаёт последнюю версию из релизов GitHub; openDownload() — открывает ссылку
 * на APK во внешнем браузере (скачивание и установку делает сам Android).
 *
 * Безопасность: только HTTPS и только хосты GitHub. В сеть уходит только запрос версии,
 * без данных пользователя.
 */
@CapacitorPlugin(name = "ZnUpdate")
public class ZnUpdatePlugin extends Plugin {
    private static final String API = "https://api.github.com/repos/meweryk/az-book-ved/releases/latest";
    private static final String ASSET = "znaki.apk";
    private static final String[] HOSTS = {
        "api.github.com", "github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"
    };
    private static final int MAX_JSON = 2 * 1024 * 1024;
    private static final Pattern TAG = Pattern.compile("^apk-v([0-9][0-9A-Za-z.]*)-([0-9]{1,9})$");

    private volatile boolean busy = false;
    private String apkUrl = null;
    private long apkSize = 0;
    private int latestCode = 0;

    private static boolean hostOk(URL u) {
        if (!"https".equals(u.getProtocol())) return false;
        for (String h : HOSTS) if (h.equalsIgnoreCase(u.getHost())) return true;
        return false;
    }

    /** HTTPS-запрос с ручными редиректами: каждый адрес проверяется по белому списку */
    private static HttpURLConnection open(String url) throws IOException {
        URL u = new URL(url);
        for (int i = 0; i < 6; i++) {
            if (!hostOk(u)) throw new IOException("Недопустимый адрес: " + u.getHost());
            HttpsURLConnection c = (HttpsURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "Znaki-Android");
            c.setRequestProperty("Accept", url.startsWith("https://api.") ? "application/vnd.github+json" : "application/octet-stream");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new IOException("Пустой редирект");
                u = new URL(u, loc);
                continue;
            }
            if (code != 200) { c.disconnect(); throw new IOException("Сервер ответил " + code); }
            return c;
        }
        throw new IOException("Слишком много перенаправлений");
    }

    // Сеть — в отдельном потоке: общий поток плагинов не ждёт загрузку
    @PluginMethod
    public void check(PluginCall call) {
        if (busy) { call.reject("Уже выполняется", "BUSY"); return; }
        busy = true;
        new Thread(() -> doCheck(call), "zn-update-check").start();
    }

    private void doCheck(PluginCall call) {
        HttpURLConnection c = null;
        try {
            c = open(API);
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            try (InputStream in = c.getInputStream()) {
                byte[] b = new byte[8192];
                int k;
                while ((k = in.read(b)) > 0) {
                    bo.write(b, 0, k);
                    if (bo.size() > MAX_JSON) throw new IOException("Слишком большой ответ");
                }
            }
            JSONObject rel = new JSONObject(new String(bo.toByteArray(), StandardCharsets.UTF_8));
            Matcher m = TAG.matcher(rel.optString("tag_name", ""));
            if (!m.matches()) throw new IOException("Непонятный номер версии в релизе");
            String latestName = m.group(1);
            latestCode = Integer.parseInt(m.group(2));
            apkUrl = null;
            apkSize = 0;
            JSONArray assets = rel.optJSONArray("assets");
            for (int i = 0; assets != null && i < assets.length(); i++) {
                JSONObject a = assets.optJSONObject(i);
                if (a != null && ASSET.equals(a.optString("name"))) {
                    apkUrl = a.optString("browser_download_url", null);
                    apkSize = a.optLong("size", 0);
                }
            }
            if (apkUrl == null || !hostOk(new URL(apkUrl))) throw new IOException("В релизе нет APK");
            JSObject r = new JSObject();
            r.put("currentName", BuildConfig.VERSION_NAME);
            r.put("currentCode", BuildConfig.VERSION_CODE);
            r.put("latestName", latestName);
            r.put("latestCode", latestCode);
            r.put("available", latestCode > BuildConfig.VERSION_CODE);
            r.put("size", apkSize);
            r.put("published", rel.optString("published_at", ""));
            r.put("notes", rel.optString("body", "").length() > 2000 ? rel.optString("body").substring(0, 2000) : rel.optString("body", ""));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Не удалось проверить обновления: " + e.getMessage(), "NETWORK");
        } finally {
            if (c != null) c.disconnect();
            busy = false;
        }
    }

    /**
     * Открыть скачивание новой версии во внешнем браузере (только ссылка из релиза GitHub).
     * Само приложение APK не скачивает и не устанавливает — это делает браузер и установщик Android,
     * поэтому разрешение «устанавливать приложения» приложению не нужно.
     */
    @PluginMethod
    public void openDownload(PluginCall call) {
        if (apkUrl == null || latestCode <= BuildConfig.VERSION_CODE) { call.reject("Сначала проверьте обновления", "NO_UPDATE"); return; }
        try {
            if (!hostOk(new URL(apkUrl))) { call.reject("bad url"); return; }
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Не удалось открыть браузер: " + e.getMessage());
        }
    }
}
