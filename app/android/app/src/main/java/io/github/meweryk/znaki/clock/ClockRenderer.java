package io.github.meweryk.znaki.clock;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;

/**
 * Рисует часы Круголѣта для виджета — те же кольца и цвета, что clock.js / vedic.css:
 * числа месяца, 9 месяцев, 9 дней седмицы, циферблат 144 частей, 16 часов,
 * в центре название часа и «час.части». Стрелки рисует renderHands() отдельно.
 * Координаты как в SVG сайта (viewBox −168…168), затем масштаб под размер картинки.
 */
public final class ClockRenderer {
    private ClockRenderer() {}

    // Цвета из vedic.css
    private static final int BG_SOFT = 0xFF1E483D, OCHRE = 0xFFC8794A, CELL = 0xFF1F4A3F, CELL_WEEK = 0xFF24564A,
        CELL_HOUR = 0xFF1A4339, LINE = 0xFF4F7A62, INK = 0xFFF1E9D2, INK_SOFT = 0xFFB7CFC3, PAST = 0xFF3A8F66,
        SKY = 0xFF8ECAE6, DARK = 0xFF0E2721, DIAL = 0xFF163A31, GOLD = 0xFFE9C46A, FACE = 0xFF13342C,
        DAY_PAST = 0xFF43A372, DAY_PAST_LINE = 0xFF5CC08B, REST = 0xFFF3C9C0, REST_LINE = 0xFFE7A79A,
        REST_TEXT = 0xFF6B2A1A, CINNABAR = 0xFFE4572E, CINNABAR_DARK = 0xFFA63C1C, REST_BIG_TEXT = 0xFFFFF3D6;

    private static final float M_OUT = 146, M_IN = 123, W_OUT = 121, W_IN = 101, D_OUT = 99, H_OUT = 76, H_IN = 55;
    private static final float D_R = 157, D_DOT = 8.2f;

    /** @param alarm ближайший будильник в ближайшие сутки (или null) */
    public static Bitmap render(KrugoletTime s, KrugoletTime alarm, ClockData data, int size) {
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        float k = size / 336f;
        c.translate(size / 2f, size / 2f);
        c.scale(k, k);

        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        fill.setStyle(Paint.Style.FILL);
        Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
        stroke.setStyle(Paint.Style.STROKE);
        Paint text = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        text.setTypeface(Typeface.SERIF);
        text.setTextAlign(Paint.Align.CENTER);

        // Фон
        fill.setColor(BG_SOFT);
        c.drawCircle(0, 0, 167, fill);
        stroke.setColor(OCHRE);
        stroke.setStrokeWidth(1.2f);
        c.drawCircle(0, 0, 167, stroke);

        // Числа месяца по внешнему кругу
        float step = 360f / s.monthDays;
        for (int d = 1; d <= s.monthDays; d++) {
            int wd = Math.floorMod(s.weekdayIdx - (s.day - d), 9);
            int f = CELL_HOUR, l = LINE, t = INK_SOFT;
            boolean bold = false;
            if (wd == 8) { f = CINNABAR; l = CINNABAR_DARK; t = REST_BIG_TEXT; }
            else if (wd == 2 || wd == 6) { f = REST; l = REST_LINE; t = REST_TEXT; }
            if (d < s.day && wd != 8) { f = DAY_PAST; l = DAY_PAST_LINE; t = INK; }
            float sw = 0.7f;
            if (d == s.day) { f = SKY; l = Color.WHITE; t = DARK; bold = true; sw = 1.4f; }
            float[] p = pt(D_R, (d - 1) * step);
            fill.setColor(f);
            c.drawCircle(p[0], p[1], D_DOT, fill);
            stroke.setColor(l);
            stroke.setStrokeWidth(sw);
            c.drawCircle(p[0], p[1], D_DOT, stroke);
            text.setColor(t);
            text.setTextSize(8.4f);
            text.setFakeBoldText(bold);
            centered(c, String.valueOf(d), p[0], p[1], text);
        }
        text.setFakeBoldText(false);

        ring(c, 9, M_IN, M_OUT, data.months, 11.5f, s.monthIdx, CELL, fill, stroke, text, true);
        ring(c, 9, W_IN, W_OUT, data.weekdays, 8.6f, s.weekdayIdx, CELL_WEEK, fill, stroke, text, true);

        // Циферблат 144 частей
        fill.setColor(DIAL);
        c.drawCircle(0, 0, D_OUT, fill);
        stroke.setColor(LINE);
        stroke.setStrokeWidth(0.6f);
        c.drawCircle(0, 0, D_OUT, stroke);
        text.setTextSize(6.4f);
        text.setColor(INK_SOFT);
        for (int i = 0; i < 144; i++) {
            boolean lng = i % 12 == 0, mid = i % 4 == 0;
            float[] a = pt(D_OUT - 1, i * 2.5f), b = pt(D_OUT - (lng ? 7 : mid ? 4.5f : 2.6f), i * 2.5f);
            stroke.setColor(lng ? GOLD : LINE);
            stroke.setStrokeWidth(lng ? 1.2f : 0.8f);
            c.drawLine(a[0], a[1], b[0], b[1], stroke);
            if (lng) {
                float[] q = pt(D_OUT - 12.5f, i * 2.5f);
                centered(c, String.valueOf(i == 0 ? 144 : i), q[0], q[1], text);
            }
        }

        String[] hours = new String[16];
        for (int i = 0; i < 16; i++) hours[i] = String.valueOf(i + 1);
        ring(c, 16, H_IN, H_OUT, hours, 9.5f, s.hour - 1, CELL_HOUR, fill, stroke, text, false);

        fill.setColor(FACE);
        c.drawCircle(0, 0, H_IN - 2, fill);
        stroke.setColor(LINE);
        stroke.setStrokeWidth(1f);
        c.drawCircle(0, 0, H_IN - 2, stroke);

        // Будильник: красная точка на кольце часов в его месте суток и «⏰ 3.072» в центре
        if (alarm != null) {
            float[] p = pt(H_OUT - 3.5f, (float) (alarm.secInDay / 86400.0 * 360.0));
            fill.setColor(CINNABAR);
            c.drawCircle(p[0], p[1], 3.4f, fill);
            stroke.setColor(REST_BIG_TEXT);
            stroke.setStrokeWidth(0.8f);
            c.drawCircle(p[0], p[1], 3.4f, stroke);
        }

        // Центр: название часа, «час.части», число и месяц
        text.setColor(GOLD);
        text.setTextSize(13f);
        c.drawText(data.hourName(s.hour - 1), 0, -19, text);
        text.setColor(INK);
        text.setTextSize(21f);
        text.setFakeBoldText(true);
        c.drawText(s.hourParts(), 0, 8, text);
        text.setFakeBoldText(false);
        text.setColor(INK_SOFT);
        text.setTextSize(8.4f);
        c.drawText(s.day + " " + data.month(s.monthIdx), 0, 27, text);
        if (alarm != null) {
            text.setColor(CINNABAR);
            text.setTextSize(8f);
            c.drawText("\u23F0 " + alarm.hourParts(), 0, 39, text);
        }
        return bmp;
    }

    /**
     * Стрелки отдельной прозрачной картинкой поверх циферблата (её можно обновлять каждую секунду):
     * золотая — часть часа (оборот за 1,5 часа), красная — ход внутри части (оборот за 37,5 с), как на сайте.
     */
    public static Bitmap renderHands(KrugoletTime s, int size) {
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        float k = size / 336f;
        c.translate(size / 2f, size / 2f);
        c.scale(k, k);
        Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeCap(Paint.Cap.ROUND);
        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        double inHour = s.secInDay % KrugoletTime.HOUR_SEC;
        double inPart = inHour % KrugoletTime.PART_SEC;

        c.save();
        c.rotate((float) (inHour / KrugoletTime.HOUR_SEC * 360.0));
        stroke.setColor(GOLD);
        stroke.setStrokeWidth(2.4f);
        c.drawLine(0, -H_IN + 3, 0, -D_OUT + 1, stroke);
        Path tip = new Path();
        tip.moveTo(0, -D_OUT + 1);
        tip.lineTo(-3.2f, -D_OUT + 8);
        tip.lineTo(3.2f, -D_OUT + 8);
        tip.close();
        fill.setColor(GOLD);
        c.drawPath(tip, fill);
        c.restore();

        c.save();
        c.rotate((float) (inPart / KrugoletTime.PART_SEC * 360.0));
        stroke.setColor(CINNABAR);
        stroke.setStrokeWidth(1f);
        c.drawLine(0, -H_IN + 3, 0, -D_OUT, stroke);
        fill.setColor(CINNABAR);
        c.drawCircle(0, -D_OUT + 3, 2.2f, fill);
        c.restore();
        return bmp;
    }

    private static float[] pt(float r, float deg) {
        double a = Math.toRadians(deg - 90);
        return new float[] { (float) (r * Math.cos(a)), (float) (r * Math.sin(a)) };
    }

    private static void centered(Canvas c, String s, float x, float y, Paint p) {
        Paint.FontMetrics fm = p.getFontMetrics();
        c.drawText(s, x, y - (fm.ascent + fm.descent) / 2f, p);
    }

    /**
     * Подпись по дуге, буква за буквой (как textPath на сайте): по центру сектора, базовая линия на радиусе r.
     * В нижней половине — против часовой стрелки и «головой» к центру, чтобы читалась слева направо.
     */
    private static void arcText(Canvas c, String label, float r, float midDeg, boolean flip, Paint p) {
        if (label.isEmpty()) return;
        Paint.Align was = p.getTextAlign();
        p.setTextAlign(Paint.Align.CENTER);
        float[] w = new float[label.length()];
        p.getTextWidths(label, w);
        float total = 0;
        for (float x : w) total += x;
        double degPerUnit = Math.toDegrees(1.0 / r);
        float pos = -total / 2f;
        for (int i = 0; i < label.length(); i++) {
            float centerOff = pos + w[i] / 2f;
            pos += w[i];
            float deg = (float) (midDeg + (flip ? -1 : 1) * centerOff * degPerUnit);
            c.save();
            if (flip) {
                c.rotate(deg + 180f);
                c.drawText(label, i, i + 1, 0, r, p);
            } else {
                c.rotate(deg);
                c.drawText(label, i, i + 1, 0, -r, p);
            }
            c.restore();
        }
        p.setTextAlign(was);
    }

    private static Path sector(float r1, float r2, float a1, float a2) {
        Path p = new Path();
        RectF o = new RectF(-r2, -r2, r2, r2), in = new RectF(-r1, -r1, r1, r1);
        p.arcTo(o, a1 - 90, a2 - a1, true);
        p.arcTo(in, a2 - 90, -(a2 - a1), false);
        p.close();
        return p;
    }

    /** Кольцо секторов: прошедшие — зелёные, текущий — небесный (как на сайте) */
    private static void ring(Canvas c, int count, float r1, float r2, String[] labels, float fontSize, int index,
                             int cellColor, Paint fill, Paint stroke, Paint text, boolean arc) {
        float step = 360f / count;
        text.setTextSize(fontSize);
        for (int i = 0; i < count; i++) {
            float a1 = i * step, a2 = (i + 1) * step;
            boolean on = i == index, past = i < index;
            Path sp = sector(r1, r2, a1 + 0.4f, a2 - 0.4f);
            fill.setColor(on ? SKY : past ? PAST : cellColor);
            c.drawPath(sp, fill);
            stroke.setColor(LINE);
            stroke.setStrokeWidth(0.6f);
            c.drawPath(sp, stroke);
            text.setColor(on ? DARK : (arc || past) ? INK : INK_SOFT);
            text.setFakeBoldText(on);
            String label = i < labels.length ? labels[i] : "";
            float mid = (r1 + r2) / 2f;
            if (arc) {
                float midA = (a1 + a2) / 2f;
                boolean flip = midA > 90 && midA < 270;
                // Подпись по дуге; в нижней половине — в обратную сторону, чтобы не вверх ногами
                float r = mid + (flip ? fontSize * 0.36f : -fontSize * 0.36f);
                arcText(c, label, r, (a1 + a2) / 2f, flip, text);
            } else {
                float[] p = pt(mid, (a1 + a2) / 2f);
                centered(c, label, p[0], p[1], text);
            }
        }
        text.setFakeBoldText(false);
    }
}
