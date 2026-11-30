package com.lexodak.app;

import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.PowerManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

/**
 * Ekran kapanma / açılma / kilit açılma olaylarını bildirir (izin gerekmez).
 * Sıkı modda "ekranı kapattı" ile "uygulamadan çıktı" ayırt edilir.
 * Ağa, kişisel veriye ya da başka uygulamalara erişmez; yalnız ekran durumu.
 */
@CapacitorPlugin(name = "EkranDurum")
public class EkranDurumPlugin extends Plugin {

    private static final int AZAMI_OLAY = 40;

    private BroadcastReceiver alici;
    private final Object kilit = new Object();
    private final List<String> olayDurum = new ArrayList<String>();
    private final List<Long> olayZaman = new ArrayList<Long>();
    private long sonKapanma = 0L;
    private long sonKilitAcma = 0L;

    @Override
    public void load() {
        alici = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) {
                    return;
                }
                String eylem = intent.getAction();
                String durum = null;
                if (Intent.ACTION_SCREEN_OFF.equals(eylem)) {
                    durum = "kapandi";
                } else if (Intent.ACTION_SCREEN_ON.equals(eylem)) {
                    durum = "acildi";
                } else if (Intent.ACTION_USER_PRESENT.equals(eylem)) {
                    durum = "kilitAcildi";
                }
                if (durum == null) {
                    return;
                }
                long t = System.currentTimeMillis();
                synchronized (kilit) {
                    if ("kapandi".equals(durum)) {
                        sonKapanma = t;
                    } else if ("kilitAcildi".equals(durum)) {
                        sonKilitAcma = t;
                    }
                    olayDurum.add(durum);
                    olayZaman.add(Long.valueOf(t));
                    while (olayDurum.size() > AZAMI_OLAY) {
                        olayDurum.remove(0);
                        olayZaman.remove(0);
                    }
                }
                JSObject veri = new JSObject();
                veri.put("durum", durum);
                veri.put("t", t);
                notifyListeners("ekran", veri);
            }
        };
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_SCREEN_OFF);
        f.addAction(Intent.ACTION_SCREEN_ON);
        f.addAction(Intent.ACTION_USER_PRESENT);
        try {
            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= 33) {
                // yalnız sistem yayınları dinlenir; dışarıdan uygulama tetikleyemesin
                ctx.registerReceiver(alici, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                ctx.registerReceiver(alici, f);
            }
        } catch (Exception e) {
            alici = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (alici != null) {
                getContext().unregisterReceiver(alici);
            }
        } catch (Exception e) {
            // zaten kayıtlı değil
        }
        alici = null;
    }

    @PluginMethod
    public void durum(PluginCall call) {
        JSObject r = new JSObject();
        boolean etkilesimli = true;
        boolean kilitli = false;
        try {
            PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                etkilesimli = pm.isInteractive();
            }
            KeyguardManager km = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) {
                kilitli = km.isKeyguardLocked();
            }
        } catch (Exception e) {
            // varsayılan değerler
        }
        JSArray olaylar = new JSArray();
        long sk;
        long ska;
        synchronized (kilit) {
            sk = sonKapanma;
            ska = sonKilitAcma;
            for (int i = 0; i < olayDurum.size(); i++) {
                JSObject o = new JSObject();
                o.put("durum", olayDurum.get(i));
                o.put("t", olayZaman.get(i).longValue());
                olaylar.put(o);
            }
        }
        r.put("etkilesimli", etkilesimli);
        r.put("kilitli", kilitli);
        r.put("sonKapanma", sk);
        r.put("sonKilitAcma", ska);
        r.put("olaylar", olaylar);
        r.put("simdi", System.currentTimeMillis());
        call.resolve(r);
    }
}
