package com.lexodak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Süre bitiş anında AlarmManager'ın çağırdığı alıcı (LexTitresimPlugin.kur ile kurulur).
 * Titreşim "alarm" olarak işaretlenir: telefon sessizde / titreşimde, kilitli ya da uygulama kapalıyken de titrer.
 * Uygulama açıkken kendi alarmı zaten titreştiriyorsa (son 5 sn) ikinci kez titretmez.
 * İzin gerekmez (VIBRATE dışında); ağa ya da kişisel veriye erişmez.
 */
public class LexTitresimAlici extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (System.currentTimeMillis() - LexTitresimPlugin.sonUygulamaTitresim < 5000) return;
        LexTitresimPlugin.titret(c, LexTitresimPlugin.arkaDesen());
    }
}
