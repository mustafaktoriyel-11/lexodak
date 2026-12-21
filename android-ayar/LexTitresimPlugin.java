package com.lexodak.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Alarm titreşimi: telefon sessiz / titreşim modunda da, uygulama arka plandayken ya da ekran kapalıyken de titrer.
 * Titreşim USAGE_ALARM olarak işaretlenir (sessiz modda yalnız medya/bildirim titreşimi kapanır, alarm kapanmaz).
 *  - kur({zaman}): bitiş anı (ms, epoch) için AlarmManager.setAlarmClock kurar (tam zamanlı alarm izni GEREKTİRMEZ,
 *    Doze'da da zamanında çalışır); öncekinin yerine geçer. iptal(): kurulanı siler.
 *  - titret(): uygulama açıkken alarm ekranının titreşimi (4,2 sn'de bir çağrılır, öncekinin yerine geçer).
 *  - dur(): çalan titreşimi keser.
 */
@CapacitorPlugin(name = "LexTitresim")
public class LexTitresimPlugin extends Plugin {

    private static final int ISTEK = 7201;
    private static final long TUR_MS = 4200;      // JS alarm döngüsüyle aynı adım
    private static final long[] TUR = { 300, 150, 300, 150, 300, 150, 300, 150, 300, 150, 300, 150, 300 }; // 3 sn titre

    static volatile long sonUygulamaTitresim = 0;

    /** Uygulama açıkken: tek tur = 3 sn titreşim (4,2 sn'ye kalan 1,2 sn sessizlik JS aralığından gelir) */
    static long[] uygulamaDesen() {
        long[] d = new long[TUR.length + 1];
        d[0] = 0;
        System.arraycopy(TUR, 0, d, 1, TUR.length);
        return d;
    }

    /** Arka plan / kilitli: 3 sn titre + 1,2 sn dur, 8 kez (~34 sn); kullanıcı uygulamayı açınca kesilir */
    static long[] arkaDesen() {
        int tekrar = 8;
        long ara = TUR_MS - 3000;
        long[] d = new long[1 + tekrar * TUR.length + (tekrar - 1)];
        int k = 0;
        d[k++] = 0;
        for (int t = 0; t < tekrar; t++) {
            for (int j = 0; j < TUR.length; j++) d[k++] = TUR[j];
            if (t < tekrar - 1) d[k++] = ara;
        }
        return d;
    }

    static Vibrator motor(Context c) {
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager m = c.getSystemService(VibratorManager.class);
            return m == null ? null : m.getDefaultVibrator();
        }
        return (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @SuppressWarnings("deprecation")
    static void titret(Context c, long[] desen) {
        try {
            Vibrator v = motor(c);
            if (v == null || !v.hasVibrator()) return;
            // v339: Android 13+ alarm titreşimi VibrationAttributes ile (MF Odak MfKilitPlugin.titret ile aynı). Eski AudioAttributes yolu
            // Mustafa'nın telefonunda titreşim modunda / arka planda titretmiyordu; MF Odak'ta (v258'den beri bu yol) titriyor.
            if (Build.VERSION.SDK_INT >= 33) {
                v.vibrate(VibrationEffect.createWaveform(desen, -1), VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM));
            } else if (Build.VERSION.SDK_INT >= 26) {
                AudioAttributes a = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
                v.vibrate(VibrationEffect.createWaveform(desen, -1), a);
            } else {
                v.vibrate(desen, -1);
            }
        } catch (Exception e) { }
    }

    private static PendingIntent alarmPi(Context c) {
        Intent i = new Intent(c, LexTitresimAlici.class).setPackage(c.getPackageName());
        return PendingIntent.getBroadcast(c, ISTEK, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @PluginMethod
    public void kur(PluginCall call) {
        Double z = call.getDouble("zaman");
        Context c = getContext();
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (z == null || am == null) { call.resolve(); return; }
        long zaman = z.longValue();
        PendingIntent pi = alarmPi(c);
        try {
            // setAlarmClock: izin gerektirmez, Doze'u aşar; "göster" niyeti uygulamayı açar
            Intent ac = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
            PendingIntent goster = ac == null ? pi
                : PendingIntent.getActivity(c, ISTEK + 1, ac, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(zaman, goster), pi);
        } catch (Exception e) {
            try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, zaman, pi); } catch (Exception x) { }
        }
        call.resolve();
    }

    @PluginMethod
    public void iptal(PluginCall call) {
        try {
            AlarmManager am = getContext().getSystemService(AlarmManager.class);
            if (am != null) am.cancel(alarmPi(getContext()));
        } catch (Exception e) { }
        call.resolve();
    }

    @PluginMethod
    public void titret(PluginCall call) {
        sonUygulamaTitresim = System.currentTimeMillis();
        titret(getContext(), uygulamaDesen());
        call.resolve();
    }

    @PluginMethod
    public void dur(PluginCall call) {
        try { Vibrator v = motor(getContext()); if (v != null) v.cancel(); } catch (Exception e) { }
        call.resolve();
    }
}
