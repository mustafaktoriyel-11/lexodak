# Lex Odak: Android yayın hazırlığı (devir notu)

Tarih: 6 Aralık 2026 · Son web/APK sürümü: **v261**

## Durum özeti
- Repo: `mustafaktoriyel-11/lexodak` (public). Web sürümü kökte (lexodak.com), Android sürümü Capacitor 8.6 kabuğu.
- Odak Okuma (özet motoru `ozet.js` + `ozet-isci.js`) bitmiş kabul edildi. **Motor iyileştirmesi durduruldu.** Yalnız kullanıcıdan gelen gerçek hata raporlarıyla dokunulacak.
- Son eklenenler (v261): Odak Okuma'da iki parmakla yakınlaştırma (panelde açınca tam ekran o yakınlıkta açılır, tam ekranda %100–300), gece okuma düğmesi (ay/güneş; sayfalar koyu zemin, tercih saklanır).

## Derleme düzeni (hazır)
- `.github/workflows/android.yml`: commit mesajında `[apk]` varsa, elle başlatılınca ya da her gece çalışır.
  - **Test APK'sı**: `assembleDebug`, sabit test imzası `android-ayar/test-imza.keystore`. Adı "Lex Odak Test". Yayın yeri: release `android-test` → `lex-odak-test.apk`.
  - **Play paketi (AAB)**: `bundleRelease`, uygulama adı "Lex Odak". Actions artifact'ı `lex-odak-aab-<imza>` (30 gün saklanır).
- Sürüm: `sw.js` içindeki `lex-odak-vNNN` → `versionName 1.0.NNN`, `versionCode NNN*100+deneme`.
- Paket adı: `com.lexodak.app`.
- Yerel eklentiler: `android-ayar/MetinTanimaPlugin.java` (ML Kit metin tanıma), `EkranDurumPlugin.java`.
- Bağımlılıklar: app, filesystem, share, splash-screen, local-notifications.
- Manifest: `SCHEDULE_EXACT_ALARM` kaldırılıyor, `clearTaskOnLaunch` açık.

## Yayından önce yapılacaklar
1. **Play yükleme anahtarı (en kritik adım).** Şu an Play anahtarı yok, AAB geçici "deneme" anahtarıyla imzalanıyor ve Play'e yüklenemez.
   - Kalıcı bir yükleme anahtarı üret: `keytool -genkeypair … -validity 10000`.
   - Anahtar dosyasını ve şifreleri güvenli bir yerde yedekle. Kaybolursa güncelleme yapılamaz.
   - Repo Settings › Secrets › Actions'a dört gizli değer ekle: `LEX_UPLOAD_KEYSTORE_B64`, `LEX_UPLOAD_STORE_PASSWORD`, `LEX_UPLOAD_KEY_ALIAS`, `LEX_UPLOAD_KEY_PASSWORD`.
   - Bunu kullanıcı yapmalı; Claude oturumu gizli değerlere erişemez. Play App Signing açılacak.
2. **Play Console hesabı.** Geliştirici hesabı (tek seferlik ücret) ve kimlik doğrulaması. Yeni kişisel hesaplarda yayından önce 12 test kullanıcısıyla 14 günlük kapalı test şartı olabilir; güncel kural kontrol edilmeli.
3. **Hedef API seviyesi.** Capacitor 8 varsayılan `targetSdk`, Play'in güncel asgarisini karşılıyor mu, kontrol et.
4. **Mağaza kaydı** (`magaza/` klasöründe hazır olanlar):
   - Hazır: ikon (512), tanıtım görseli (1024×500), 2 ekran görüntüsü (çalışma, mevzuat), logolar.
   - Eksik: Odak Okuma ve kütüphane ekran görüntüleri (en az 4–8 adet önerilir), kısa ve uzun açıklama metni.
5. **Politika formları:**
   - Gizlilik politikası URL'si: `lexodak.com/gizlilik.html` (kamera/dosya kullanımı içeriği güncel mi, kontrol et).
   - Veri güvenliği formu: veriler cihazda kalıyor mu, sunucuya giden bir şey var mı?
   - İçerik derecelendirmesi, hedef kitle, reklam yok beyanı.
6. **İzin denetimi.** Derlenen AAB'deki izinleri listele (`aapt dump permissions` ya da `bundletool`). Gereksiz izin kalmasın.
7. **Son test turu.** Temiz kurulum, çevrimdışı açılış, bildirimler, dosya indirme (Belgeler › Lex Odak), ML Kit OCR, Android 10 / 13 / 14 cihazlar.

## Çalışma kuralları
- Kitap sayfaları ve kullanıcının notları **public repoya konmaz**. Test dosyaları `/home/claude/ozet-test/` altında kalır.
- Push izni var.
- Commit sonu satırları her oturumun kendi ek bilgisiyle yazılır.
- APK derleme durumu: `gh api repos/mustafaktoriyel-11/lexodak/actions/runs?per_page=3`.
