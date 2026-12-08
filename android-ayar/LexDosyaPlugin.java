package com.lexodak.app;

import android.annotation.SuppressLint;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * İndirilenler/Lex Odak klasörüne kalıcı kayıt (Android 10+ MediaStore, izin GEREKTİRMEZ).
 * Android 11+'da Filesystem eklentisinin Directory.Documents ile doğrudan dosya yolu yazması kapsamlı depolama yüzünden
 * reddediliyordu; MediaStore.Downloads sistemin resmî yoludur. Aynı ad varsa sistem "ad (1).pdf" yapar.
 *  - ac({ad, mime}): bekleyen (IS_PENDING) dosya açar, {id, ad} döner. Android 10 öncesinde "ESKI" koduyla reddeder
 *    (JS o zaman Filesystem yoluna döner).
 *  - yaz({id, veri}): base64 parça ekler (büyük dosyalar parça parça gelir).
 *  - bitir({id}): dosyayı görünür yapar, {yol, ad, uri} döner.
 *  - iptal({id}): yarım dosyayı siler.
 */
@SuppressLint("NewApi")
@CapacitorPlugin(name = "LexDosya")
public class LexDosyaPlugin extends Plugin {

    private static final String KLASOR = "Lex Odak";

    private static class Acik {
        Uri uri;
        OutputStream os;
    }

    private final Map<String, Acik> acik = new HashMap<>();

    private ContentResolver r() {
        return getContext().getContentResolver();
    }

    @PluginMethod
    public synchronized void ac(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) {
            call.reject("Android 10 öncesi", "ESKI");
            return;
        }
        String ad = call.getString("ad", "dosya");
        String mime = call.getString("mime", "application/octet-stream");
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, ad);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/" + KLASOR);
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri u = r().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) {
                call.reject("Dosya oluşturulamadı");
                return;
            }
            OutputStream os = r().openOutputStream(u, "w");
            if (os == null) {
                try { r().delete(u, null, null); } catch (Exception e) { }
                call.reject("Dosya açılamadı");
                return;
            }
            Acik a = new Acik();
            a.uri = u;
            a.os = os;
            String id = UUID.randomUUID().toString();
            acik.put(id, a);
            JSObject o = new JSObject();
            o.put("id", id);
            call.resolve(o);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()));
        }
    }

    @PluginMethod
    public synchronized void yaz(PluginCall call) {
        Acik a = acik.get(call.getString("id", ""));
        String veri = call.getString("veri", "");
        if (a == null) {
            call.reject("Dosya açık değil");
            return;
        }
        try {
            if (veri != null && veri.length() > 0) a.os.write(Base64.decode(veri, Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            temizle(call.getString("id", ""), true);
            call.reject(String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()));
        }
    }

    @PluginMethod
    public synchronized void bitir(PluginCall call) {
        String id = call.getString("id", "");
        Acik a = acik.get(id);
        if (a == null) {
            call.reject("Dosya açık değil");
            return;
        }
        try {
            a.os.flush();
            a.os.close();
            acik.remove(id);
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            r().update(a.uri, v, null, null);
            String ad = "";
            Cursor c = r().query(a.uri, new String[] { MediaStore.MediaColumns.DISPLAY_NAME }, null, null, null);
            if (c != null) {
                try { if (c.moveToFirst()) ad = c.getString(0); } finally { c.close(); }
            }
            JSObject o = new JSObject();
            o.put("ad", ad);
            o.put("yol", "İndirilenler › " + KLASOR + " › " + ad);
            o.put("uri", a.uri.toString());
            call.resolve(o);
        } catch (Exception e) {
            temizle(id, true);
            call.reject(String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()));
        }
    }

    @PluginMethod
    public synchronized void iptal(PluginCall call) {
        temizle(call.getString("id", ""), true);
        call.resolve();
    }

    private void temizle(String id, boolean sil) {
        Acik a = acik.remove(id);
        if (a == null) return;
        try { a.os.close(); } catch (Exception e) { }
        if (sil) {
            try { r().delete(a.uri, null, null); } catch (Exception e) { }
        }
    }
}
