import io.github.meweryk.znaki.clock.KrugoletTime;

/** Печатает время Круголѣта для моментов из аргументов (см. check-widget-time.mjs) */
public class KrugoletCheck {
    public static void main(String[] a) {
        double off = Double.parseDouble(a[0]);
        int start = Integer.parseInt(a[1]);
        StringBuilder sb = new StringBuilder();
        for (int i = 2; i < a.length; i++) {
            KrugoletTime s = KrugoletTime.at(Long.parseLong(a[i]), off, start);
            sb.append(s.year).append(' ').append(s.monthIdx + 1).append(' ').append(s.day).append(' ')
              .append(s.weekdayIdx).append(' ').append(s.hour).append(' ').append(s.part).append(' ')
              .append(s.monthDays).append(' ').append(s.krugLeto).append('\n');
        }
        System.out.print(sb);
    }
}
