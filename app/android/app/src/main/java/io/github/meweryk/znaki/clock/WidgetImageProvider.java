package io.github.meweryk.znaki.clock;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Отдаёт рабочему столу картинки часов (только чтение, только файлы циферблата и стрелок).
 * Картинка передаётся адресом, а не самим изображением: так нет предела размера
 * у передачи между процессами, и часы остаются чёткими на больших экранах.
 */
public class WidgetImageProvider extends ContentProvider {
    private static final String[] NAMES = { "clock-a.png", "clock-b.png", "hands-a.png", "hands-b.png" };
    private static int turnDial = 0, turnHands = 0;

    public static String authority(Context ctx) {
        return ctx.getPackageName() + ".widgetimg";
    }

    private static File dir(Context ctx) {
        File d = new File(ctx.getFilesDir(), "widget");
        //noinspection ResultOfMethodCallIgnored
        d.mkdirs();
        return d;
    }

    /**
     * Сохраняет картинку попеременно в два файла и возвращает новый адрес (рабочий стол перечитает).
     * @param hands true — стрелки (обновляются каждую секунду), false — циферблат
     */
    public static synchronized Uri publish(Context ctx, Bitmap bmp, boolean hands) throws IOException {
        int idx;
        if (hands) { turnHands = 1 - turnHands; idx = 2 + turnHands; }
        else { turnDial = 1 - turnDial; idx = turnDial; }
        File f = new File(dir(ctx), NAMES[idx]);
        try (FileOutputStream os = new FileOutputStream(f)) {
            bmp.compress(Bitmap.CompressFormat.PNG, 100, os);
        }
        return new Uri.Builder().scheme("content").authority(authority(ctx)).appendPath(NAMES[idx])
            .appendQueryParameter("t", String.valueOf(System.currentTimeMillis())).build();
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("read only");
        String name = uri.getLastPathSegment();
        Context ctx = getContext();
        if (ctx == null || name == null) throw new FileNotFoundException();
        for (String n : NAMES) {
            if (n.equals(name)) {
                return ParcelFileDescriptor.open(new File(dir(ctx), n), ParcelFileDescriptor.MODE_READ_ONLY);
            }
        }
        throw new FileNotFoundException();
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "image/png"; }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
