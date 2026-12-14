package io.github.meweryk.znaki.clock;

/**
 * Время Круголѣта Числобога — тот же расчёт, что toSlavic() в kolyadaDar.js:
 * фиксированный пояс UTC+offset (без летнего времени), сутки начинаются вечером
 * (по умолчанию 19:30), 16 часов по 5400 с, час = 144 части по 37,5 с.
 * Отсчёт непрерывный от 1 Рамхатъ 7521 = 23.09.2012; лѣто 365 дней, каждое 16-е — 369.
 * Класс без зависимостей от Android: проверяется на обычной JVM (см. app/tools/).
 */
public final class KrugoletTime {
    public static final int YEAR_REF = 7521;
    /** Номер суток 23.09.2012 от 01.01.1970 */
    public static final long YEAR_REF_DAY = 15606;
    public static final double HOUR_SEC = 5400;
    public static final double PART_SEC = 37.5;

    /** Длина месяцев: обычное лѣто и священное (из kolyadaDar.json) */
    public static final int[] DAYS_SIMPLE = { 41, 40, 41, 40, 41, 40, 41, 40, 41 };
    public static final int[] DAYS_SACRED = { 41, 41, 41, 41, 41, 41, 41, 41, 41 };

    public int year;          // лѣто, например 7535
    public int letoInCircle;  // 1..16
    public int krugLeto;      // 1..144
    public int monthIdx;      // 0..8
    public int day;           // 1..41
    public int monthDays;     // 40 или 41
    public int weekdayIdx;    // 0..8 (0 — Понедельникъ, 8 — Неделя)
    public int hour;          // 1..16
    public int part;          // 1..144
    public double secInDay;   // секунд от начала славянских суток
    public long dayNumber;

    public static long yearStartDayNumber(int slavicYear) {
        long n = slavicYear - YEAR_REF;
        long blocks = Math.floorDiv(n, 16);
        return YEAR_REF_DAY + blocks * 5844 + (n - blocks * 16) * 365;
    }

    public static int letoOf(int slavicYear) {
        int l = Math.floorMod(slavicYear, 16);
        return l == 0 ? 16 : l;
    }

    /**
     * @param epochMs     момент времени (System.currentTimeMillis())
     * @param utcOffsetH  пояс в часах (по умолчанию 2)
     * @param dayStartMin начало суток в минутах от полуночи пояса (по умолчанию 19*60+30)
     */
    public static KrugoletTime at(long epochMs, double utcOffsetH, int dayStartMin) {
        KrugoletTime s = new KrugoletTime();
        double zoned = epochMs + utcOffsetH * 3600000.0;
        long zMs = (long) Math.floor(zoned);
        long dn = Math.floorDiv(zMs, 86400000L);
        double localSec = (zoned - dn * 86400000.0) / 1000.0;
        double secInDay = localSec - dayStartMin * 60.0;
        if (secInDay >= 0) dn += 1;
        else secInDay += 86400;
        if (secInDay >= 86400) secInDay = 86399.999;

        int y = (int) Math.floor(dn / 365.2425) + 1970 + 5509;
        while (dn < yearStartDayNumber(y)) y--;
        while (dn >= yearStartDayNumber(y + 1)) y++;
        int left = (int) (dn - yearStartDayNumber(y));
        boolean sacred = letoOf(y) == 16;
        int[] md = sacred ? DAYS_SACRED : DAYS_SIMPLE;
        int m = 0;
        while (m < 8 && left >= md[m]) { left -= md[m]; m++; }

        s.year = y;
        s.letoInCircle = letoOf(y);
        s.krugLeto = Math.floorMod(y - YEAR_REF, 144) + 1;
        s.monthIdx = m;
        s.day = left + 1;
        s.monthDays = md[m];
        s.weekdayIdx = (int) Math.floorMod(dn - YEAR_REF_DAY, 9L);
        int h = (int) Math.floor(secInDay / HOUR_SEC);
        s.hour = Math.min(Math.max(h, 0), 15) + 1;
        double rem = secInDay % HOUR_SEC;
        s.part = (int) Math.floor(rem / PART_SEC) + 1;
        s.secInDay = secInDay;
        s.dayNumber = dn;
        return s;
    }

    /** «12.103» — час и пройденные части, как в центре часов */
    public String hourParts() {
        return hour + "." + String.format(java.util.Locale.ROOT, "%03d", part - 1);
    }

    /** Миллисекунды до начала следующей части часа */
    public static long msToNextPart(long epochMs, double utcOffsetH, int dayStartMin) {
        KrugoletTime s = at(epochMs, utcOffsetH, dayStartMin);
        double inPart = (s.secInDay % HOUR_SEC) % PART_SEC;
        long ms = (long) Math.ceil((PART_SEC - inPart) * 1000.0);
        return Math.max(250, ms);
    }
}
