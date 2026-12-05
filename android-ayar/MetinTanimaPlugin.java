package com.lexodak.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/**
 * Cihaz içi metin tanıma (Google ML Kit, Latin alfabesi; model APK'nın içinde, internet gerekmez).
 * Özet motoru taranmış/fotoğraf sayfalarını Tesseract yerine bununla okur: çok daha hızlıdır.
 * Girdi: JPEG/PNG (base64). Çıktı: satırlar ve sözcükler, piksel kutuları ve güven (0–100).
 * Görüntü yalnızca bellekte işlenir; hiçbir yere gönderilmez ya da kaydedilmez.
 */
@CapacitorPlugin(name = "MetinTanima")
public class MetinTanimaPlugin extends Plugin {

    private TextRecognizer tanici;

    private TextRecognizer tanici() {
        if (tanici == null) {
            tanici = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        }
        return tanici;
    }

    private static JSObject kutu(JSObject o, Rect r) {
        if (r != null) {
            o.put("x0", r.left);
            o.put("y0", r.top);
            o.put("x1", r.right);
            o.put("y1", r.bottom);
        }
        return o;
    }

    private static Integer guven(Float g) {
        return g == null ? null : Math.round(g * 100f);
    }

    @PluginMethod
    public void oku(PluginCall call) {
        String veri = call.getString("resim");
        if (veri == null || veri.isEmpty()) {
            call.reject("resim yok");
            return;
        }
        int virgul = veri.indexOf(',');
        if (veri.startsWith("data:") && virgul > 0) {
            veri = veri.substring(virgul + 1);
        }
        final Bitmap bmp;
        try {
            byte[] b = Base64.decode(veri, Base64.DEFAULT);
            bmp = BitmapFactory.decodeByteArray(b, 0, b.length);
        } catch (Exception e) {
            call.reject("resim çözülemedi");
            return;
        }
        if (bmp == null) {
            call.reject("resim çözülemedi");
            return;
        }
        InputImage img = InputImage.fromBitmap(bmp, 0);
        tanici().process(img)
            .addOnSuccessListener(sonuc -> {
                JSArray satirlar = new JSArray();
                for (Text.TextBlock blok : sonuc.getTextBlocks()) {
                    for (Text.Line satir : blok.getLines()) {
                        JSObject s = kutu(new JSObject(), satir.getBoundingBox());
                        s.put("t", satir.getText());
                        Integer gs = guven(satir.getConfidence());
                        if (gs != null) s.put("g", gs);
                        JSArray sozcukler = new JSArray();
                        for (Text.Element el : satir.getElements()) {
                            JSObject w = kutu(new JSObject(), el.getBoundingBox());
                            w.put("t", el.getText());
                            Integer gw = guven(el.getConfidence());
                            if (gw != null) w.put("g", gw);
                            sozcukler.put(w);
                        }
                        s.put("w", sozcukler);
                        satirlar.put(s);
                    }
                }
                JSObject r = new JSObject();
                r.put("satirlar", satirlar);
                r.put("en", bmp.getWidth());
                r.put("boy", bmp.getHeight());
                bmp.recycle();
                call.resolve(r);
            })
            .addOnFailureListener(e -> {
                bmp.recycle();
                call.reject("tanıma başarısız: " + e.getMessage());
            });
    }

    @Override
    protected void handleOnDestroy() {
        if (tanici != null) {
            try { tanici.close(); } catch (Exception ignored) { }
            tanici = null;
        }
    }
}
