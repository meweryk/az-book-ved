package io.github.meweryk.znaki.clock;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Названия месяцев, дней седмицы и часов — из той же kolyadaDar.json, что у сайта
 * (лежит в APK: assets/public/kolyadaDar.json), и настройки часов: пояс и начало суток.
 * Настройки сайт внутри приложения передаёт сюда сам (плагин Znaki.setClock).
 */
public final class ClockData {
    public static final String PREFS = "znaki_clock";
    public static final double DEFAULT_OFFSET = 2;
    public static final int DEFAULT_DAY_START = 19 * 60 + 30;

    public final String[] months = new String[9];
    public final String[] weekdays = new String[9];
    public final String[] hours = new String[16];

    private static ClockData cached;

    public static synchronized ClockData get(Context ctx) {
        if (cached == null) cached = load(ctx.getApplicationContext());
        return cached;
    }

    private static ClockData load(Context ctx) {
        ClockData d = new ClockData();
        try (InputStream in = ctx.getAssets().open("public/kolyadaDar.json")) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int k;
            while ((k = in.read(b)) > 0) bo.write(b, 0, k);
            JSONObject j = new JSONObject(new String(bo.toByteArray(), StandardCharsets.UTF_8));
            names(j.optJSONArray("months"), d.months);
            names(j.optJSONArray("weekdays"), d.weekdays);
            names(j.optJSONArray("hours_16"), d.hours);
        } catch (Exception ignored) {
            // Без файла часы всё равно идут: вместо названий — номера
        }
        return d;
    }

    private static void names(JSONArray a, String[] out) {
        for (int i = 0; i < out.length; i++) {
            JSONObject o = a == null ? null : a.optJSONObject(i);
            out[i] = o == null ? String.valueOf(i + 1) : o.optString("name", String.valueOf(i + 1));
        }
    }

    public String month(int i) { return months[Math.floorMod(i, 9)]; }
    public String hourName(int i) { return hours[Math.floorMod(i, 16)]; }

    public static double utcOffset(Context ctx) {
        return prefs(ctx).getFloat("utcOffset", (float) DEFAULT_OFFSET);
    }

    public static int dayStartMin(Context ctx) {
        return prefs(ctx).getInt("dayStartMin", DEFAULT_DAY_START);
    }

    public static void save(Context ctx, double utcOffset, int dayStartMin) {
        prefs(ctx).edit().putFloat("utcOffset", (float) utcOffset).putInt("dayStartMin", dayStartMin).apply();
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
