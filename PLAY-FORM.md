# Lex Odak: Play Console formları (telefonda adım adım)

Hazırlandı: 8 Aralık 2026 · v324 APK bilgisine göre · paket `com.lexodak.app` · yalnız Türkiye · Kategori Eğitim.
MF Odak'ın girilmiş beyanlarıyla (`odak/PLAY-DEVIR.md` bölüm 3) tutarlı tutuldu; fark olan yerler "MF Odak ile" diye işaretli.
Emin olmadığım yerlerde "Play Console'da gördüğün seçenekleri bana yaz" notu var, uydurma yok.

---

## 1. Uygulama içeriği (Politika > Uygulama içeriği)

### 1.1 Gizlilik politikası
- URL: `https://lexodak.com/gizlilik.html`
- Sayfa 8 Aralık 2026 güncellemesiyle anonim sayacı, Belgeler/Lex Odak klasörünü ve silme yolunu anlatıyor. Göndermeden önce bu URL'nin açıldığını telefonda bir kez kontrol et.

### 1.2 Reklamlar
- "Uygulamanız reklam içeriyor mu?" → **Hayır**.

### 1.3 Uygulama erişimi
- "Uygulamanın tüm işlevleri özel erişim gerektirmeden kullanılabilir" → **Seç** (tüm işlevler kısıtlamasız).
- Hesap, giriş, şifre, üyelik yok; test hesabı vermen gerekmiyor.

### 1.4 İçerik derecelendirmesi (IARC anketi)
- E-posta: odak.lex@gmail.com
- Kategori: **Referans, haber veya eğitim** (Play'de "Referans, Haber veya Eğitim" / "Reference, News or Educational" olarak geçer). Oyun değil, sosyal ağ değil.
- Sorular (soru sırası değişebilir; Play'de gördüğün başlıklara göre eşle):
  - Şiddet: **Hayır**. Not: Ceza hukuku soruları ve karar özetleri suç tiplerini metin olarak anlatır (TCK, silahlı örgüt üyeliği vb.), ama görsel/etkileşimli şiddet yok. Tapınak/Roma teması kodda kontrol edildi (`js/24-tapinak.js`, `js/21-ufuk.js`): Roma hukuku odaları, hukuk bilginleri ve rütbe unvanları; savaş, silah ya da şiddet sahnesi yok. Anket "hukuki/eğitsel metinde suç anlatımı" diye ayrı bir soru sorarsa **Hayır** de, yalnız metin düzeyinde ve eğitim amaçlı olduğunu not et.
  - Kan/gore: **Hayır**.
  - Cinsellik/çıplaklık: **Hayır**.
  - Küfür/kaba dil: **Hayır**.
  - Uyuşturucu, alkol, tütün (görsel ya da teşvik): **Hayır**. (Ceza hukuku test metinlerinde "uyuşturucu madde ticareti" gibi suç adları geçebilir; kullanımı teşvik etmez. Anket sorarsa Hayır.)
  - Kumar / simüle kumar: **Hayır**.
  - Korku: **Hayır**.
  - Kullanıcı etkileşimi (kullanıcıların birbiriyle iletişimi, içerik paylaşımı): **Hayır**. Not: kullanıcı kendi notunu/özetini dosya ya da resim olarak telefonun paylaşım menüsüyle dışarı verebilir, ama uygulama içinde başkalarına iletişim/yayın kanalı yok. Anket "kullanıcılar içerik paylaşabilir mi" diye sorarsa: uygulama içi paylaşım yok, **Hayır**. Sistem paylaşım menüsü sorulursa Play'de gördüğün ifadeyi bana yaz.
  - Konum paylaşımı: **Hayır** (konum izni yok; okul/şehir listeden elle seçilir, cihaz konumu değildir).
  - Dijital satın alma / uygulama içi satın alma: **Hayır**.
  - Gerçek para ile harcama, loot box vb.: **Hayır**.
  - Kişisel bilgi paylaşımı (ad, adres vb. başkalarına görünür): **Hayır**.
- Beklenen sonuç: tüm bölgelerde en düşük yaş sınıfı (IARC 3+/Herkes). Hedef kitle 18+ ayrı bölümdür; derecelendirme ile çelişmez.

### 1.5 Hedef kitle ve içerik
- Hedef yaş grubu: yalnızca **18 ve üzeri**.
- "Uygulama çocuklara hitap ediyor mu?" → Hayır (hukuk öğrencileri, lisans ve HMGS).
- Aile Politikası/Çocuklar programı sorusu çıkmaz (yalnız 18+ seçildiğinde çıkmaz; çıkarsa yazıp bana ilet).
- MF Odak ile fark: MF Odak 13-15/16-17/18+ seçti (YKS/LGS). Lex Odak yalnız 18+; bu bilinçli fark.

### 1.6 Diğer beyanlar
- Haber uygulaması mı? **Hayır**.
- Devlet uygulaması mı? **Hayır**. Ama uygulama mevzuat.gov.tr'den alınan kanun metinlerini gösteriyor; resmî kurumla bağlantısı yok ve bunu uygulama, gizlilik ve koşullar zaten söylüyor. Play "devlet adına mı yayınlıyorsun" diye sorarsa Hayır.
- Finans özellikleri: **Yok**.
- Sağlık uygulaması: **Hayır** (sağlık özelliği yok).
- COVID-19 temaslı takip/durum: **Hayır**.
- Kripto, kişisel kredi, kumar: **Hayır**.
- Reklam kimliği (Advertising ID) beyanı: **Hayır, kullanmıyor** (reklam SDK'sı yok). Not: targetSdk 36 ile Play bu soruyu sorar; AD_ID izni de manifestte yok.
- Sağlık Bağlantısı (Health Connect), tam ekran bildirim, VPN, hepsi **Hayır/geçerli değil**.
- Tam ekran niyet, exact alarm izin formu: **gerekmez** (SCHEDULE_EXACT_ALARM yok; sayaç bitişi `AlarmManager.setAlarmClock` ile, ayrı izin gerektirmez). MF Odak ile fark: MF Odak SCHEDULE_EXACT_ALARM bildirdi, Lex'te bildirilecek bir şey yok. Play "alarm/hatırlatıcı uygulamasısın" formunu çıkarırsa Console'da gördüğün seçenekleri bana yaz.

### 1.7 Veri güvenliği formu

**Başlangıç soruları**
- Uygulama kullanıcı verisi toplar veya paylaşır mı? → **Evet** (anonim sayaç + ML Kit tanılama yüzünden).
- Toplanan tüm kullanıcı verileri aktarım sırasında şifreleniyor mu? → **Evet** (sayaç HTTPS ile script.google.com'a; ML Kit verisi HTTPS).
- Kullanıcıların verilerinin silinmesini isteyebileceği bir yol sağlıyor musun? → **Evet**.
  - Veri silme URL'si: `https://lexodak.com/veri-silme/`
  - Hesap yok; yol e-posta (odak.lex@gmail.com, konu "Lex Odak veri silme"), 30 gün içinde.
- Hesap oluşturma: **Uygulama hesap oluşturmaya izin vermiyor** (hesap yok).
- Bağımsız güvenlik incelemesi (MASA): **Hayır / atla**.
- Aile Politikası uyumu: yalnız 18+ olduğu için sorulmayabilir; sorulursa Console'daki seçenekleri bana yaz.

**Toplanan veri türleri (yalnız bunları işaretle, gerisi boş)**

| Play kategorisi | Veri türü | İşaretle? |
|---|---|---|
| Kişisel bilgiler | Diğer bilgiler (okul/şehir, sınıf düzeyi) | Evet, öneri aşağıda |
| Cihaz veya diğer kimlikler | Cihaz veya diğer kimlikler (rastgele L-XXXXXX) | Evet |
| Uygulama etkinliği | Uygulama etkileşimleri (açılış, açılış biçimi) | Evet, öneri aşağıda |
| Uygulama bilgileri ve performans | Teşhis | Evet (ML Kit) |
| Konum, Finans, Sağlık, Mesajlar, Fotoğraf/video, Ses, Dosyalar, Takvim, Kişiler, Web geçmişi | | **Hayır** |

Kullanıcının PDF, fotoğraf, not, kalem notu ve OCR metni **cihazdan çıkmıyor**; "Fotoğraf ve videolar", "Dosyalar ve belgeler" **işaretlenmez** (toplanmıyor, sunucuya gitmiyor).

**1) Cihaz veya diğer kimlikler**
- Toplanıyor: Evet. Paylaşılıyor: **Hayır** (veri geliştiricinin kendi Google E-Tablolar dosyasında; Google burada geliştirici adına barındıran hizmet sağlayıcıdır. Play, "hizmet sağlayıcıya veri aktarımı"nı, geliştirici adına işleme ve açıklanmış amaçla ise "paylaşma" saymaz; MF Odak'ta da böyle işaretlendi).
- Zorunlu mu isteğe bağlı mı: **Zorunlu** (kullanıcı kapatamaz; ayar yok). Not: devir notu, "isteğe bağlı sayaç anahtarı" eklenip eklenmeyeceğini Mustafa'ya sormuştu. Anahtar eklenirse bu cevap "isteğe bağlı" olur (aşağıda açık nokta 1).
- Amaç: **Analizler**. İşaretlenecek başka amaç yok.
- Gerekçe: rastgele kalıcı kimlik; telefonun/Google hesabının kimliği değil, adına bağlı değil.

**2) Kişisel bilgiler > Diğer bilgiler (okul/şehir ve sınıf)**
- Öneri: bu kalemi **Diğer bilgiler** altında işaretle; **Konum** (yaklaşık konum) olarak işaretleme.
- Gerekçe: Okul adı/şehir kullanıcı tarafından listeden elle seçilir, cihaz konumu değildir ve konum izni yok; Play'in "Konum" tanımı kullanıcı/cihazın fiziksel konumudur. Sınıf düzeyi (1–4/HMGS) ve okul bilgisi kimliksiz, ama "kullanıcıdan alınan diğer bilgi" sınıfına en yakın. Bu belirsiz bir eşleme; Play incelemesi şehri konum sayarsa düzeltme gerekir. Daha temkinli alternatif: ek olarak "Yaklaşık konum"u da işaretlemek (aşırı beyan zararsızdır, eksik beyan ise politika ihlalidir). Karar Mustafa'nın (açık nokta 2).
- Toplanıyor: Evet. Paylaşılıyor: **Hayır**. Zorunlu mu: **İsteğe bağlı** (okul/şehir/sınıf seçmek zorunlu değil, "şimdilik atla" var; seçilirse gider).
- Amaç: **Analizler**.

**3) Uygulama etkinliği > Uygulama etkileşimleri**
- Öneri: işaretle. Gerekçe: sayaç her uygulama açılışında (günde ve bilgi değişiminde bir kez) "açıldı, şu biçimle (kurulu uygulama/tarayıcı/içi tarayıcı), şu platformda" kaydı gönderiyor; bu "uygulama etkileşimi" tanımına uyar. MF Odak "uygulama etkinliği" işaretlemişti; tutarlı. Çalışma süreleri, notlar, test sonuçları gönderilmiyor, bu yüzden "Oyun içi eylemler", "Arama geçmişi", "Yüklü uygulamalar", "Diğer kullanıcı tarafından oluşturulan içerik" **işaretlenmez**.
- Toplanıyor: Evet. Paylaşılıyor: Hayır. Zorunlu: **Zorunlu** (kapatılamıyor). Amaç: **Analizler**.

**4) Uygulama bilgileri ve performans > Teşhis** (ML Kit; MF Odak ile aynı)
- Toplanıyor: Evet (Google ML Kit metin tanıma, Android'de el yazısı/taranmış sayfa okuma için pakette gelir, cihaz üstü). Google'ın ML Kit veri açıklamasına göre cihaz bilgisi, uygulama bilgisi, kurulum başına tanımlayıcı, performans ölçümleri, olay ve hata kodları HTTPS ile Google'a gidebilir; açıklama "tanılama ve kullanım analizi için" diyor ve "üçüncü taraflara aktarılmaz" diyor (developers.google.com/ml-kit/android-data-disclosure, 8 Aralık 2026'da okundu).
- Paylaşılıyor: **Hayır** (MF Odak ile aynı).
- Zorunlu: **Zorunlu**. Amaç: Google'ın metni "tanılama ve kullanım analizi" diyor; Play'de en yakın amaç **Analizler** (gerekirse ek: **Uygulama işlevselliği**). Play Console'da hangi amaç kutularını gördüğünü ve MF Odak'ta hangilerini işaretlediğini kontrol edip aynısını seç; MF Odak'ta işaretlenen amaçlar bu depoda yazılı değil.
- İşaretlenmeyecek: Çökme günlükleri (Lex Odak'ta çökme SDK'sı yok; ML Kit "çökme" demiyor), Diğer uygulama performansı verisi.

**Veri güvenliği özet kartı (Play'in gösterdiği)**: "Veri paylaşılmıyor; bu uygulama şu veri türlerini toplayabilir: Uygulama bilgileri ve performans, Cihaz veya diğer kimlikler, Uygulama etkinliği, Kişisel bilgiler. Veriler aktarım sırasında şifrelenir. Veri silme isteyebilirsin." Bu kartın bu şekilde göründüğünü son ekranda doğrula.

**Her veri türü için aynı sorular (Play'in sırası)**
1. Bu veri toplanıyor mu, paylaşılıyor mu → Toplanıyor (paylaşılıyor işaretlenmez).
2. Bu veri geçici mi işleniyor (yalnız bellekte)? → **Hayır** (sayaç kaydı tabloda 12 ay tutuluyor).
3. Zorunlu mu isteğe bağlı mı → yukarıdaki tablolar.
4. Amaçlar → yukarıdaki tablolar.

**İzinler/ek beyanlar**
- Bildirim izni (POST_NOTIFICATIONS): isteğe bağlı hatırlatma ve süre bitimi; Console'da ayrı beyan gerekmeyebilir.
- Ekranı açık tutma (WAKE_LOCK) ve ekran kilidi durumu (yalnız Sıkı mod): ayrı Play formu yok.

---

## 2. Mağaza kaydı (Büyüme > Mağaza varlığı > Ana mağaza girişi)

### 2.1 Uygulama adı (≤30)
- A) `Lex Odak` (8). Önerilen: marka adı, düz.
- B) `Lex Odak: Hukuk Çalışma` (23)
- C) `Lex Odak - Hukuk Öğrencisi` (26)
- Play meta veri politikası: ad içinde "en iyi", "ücretsiz", emoji, simge yok; yukarıdakilerde yok. Arama için B ya da C'deki "Hukuk" anahtarı faydalı; ama MF Odak'ın adı da yalnız marka olduğundan tutarlılık için A. Karar Mustafa'nın (açık nokta 3).

### 2.2 Kısa açıklama (≤80)
- A (67): `Hukuk öğrencileri için mevzuat, test, odak sayacı ve çalışma takibi`
- B (76): `Mevzuat, günlük test, odak sayacı ve takip: hukuk öğrencisinin çalışma aracı`
- C (67): `Hukuk fakültesi ve HMGS çalışması için mevzuat, test ve odak sayacı`
- Karakter sayıları yazılı; Play'in kendi sayacıyla bir kez daha bak.

### 2.3 Uzun açıklama (≤4000; aşağıdaki metin yaklaşık 2300 karakter)

Kopyalanacak metin (Türkçe, emoji yok):

```
Lex Odak, hukuk fakültesi öğrencileri ve HMGS'ye hazırlananlar için hazırlanmış ücretsiz bir çalışma uygulamasıdır. Üyelik, giriş ve reklam yoktur.

MEVZUAT
Temel kanunların metni uygulamanın içinde. Bir kez indirildikten sonra internet olmadan da açılır. Maddelere favori ve not ekleyebilir, her kanunda resmî metne (mevzuat.gov.tr) geçebilirsin. Her kanunun son kontrol tarihi yanında yazılıdır.

ODAK SAYACI
Odak turlarıyla çalış: 25, 40 ya da 50 dakika, serbest kronometre ya da kendi süren. Mola ve uzun mola kendiliğinden gelir. Çalıştığın dersi seç, süre bitince bildirim al. İstersen Sıkı mod ile uygulamadan çıkarsan turun geçersiz sayılmasını seç. Arka plan sesi seçenekleri var.

GÜNLÜK TEST VE KLASİK SINAV
Her gün sınıfına göre hazırlanmış kısa bir test çöz. Kütüphane sekmesinde ders ders klasik sınav soruları, IRAC çözümleriyle birlikte yer alır.

KÜTÜPHANE VE ODAK OKUMA
Ders notlarını, PDF'lerini ve tahta fotoğraflarını derse göre rafa ekle. Odak Okuma ile belgelerin üzerine kalemle not al, fosforlu ve şekil ekle, özetle. Taranmış sayfalardan cihaz üstünde metin okuma desteklenir. Dosyaların yalnızca telefonunda kalır; yedek alıp geri yükleyebilirsin.

TAKİP
Haftalık programını kur, sınav takvimini ekle, ders ortalamanı hesapla. Çalışma sürelerini ders ve gün bazında gör, deneme netlerini kaydet. İstersen kısa bir çalışma analizi al.

HUKUKÇUNUN UFKU
Çalıştıkça ilerleyen seri ve rütbe sistemi; Roma hukuku odalarından oluşan bir tapınağı keşfet ve her odada kısa sorularla bilgini dene.

GÖRÜNÜM
Gece modu, yazı boyutu ve yazı tipi seçenekleri, okul rozeti ve ders listesi düzenleme.

GİZLİLİK
Çalışma kayıtların, notların ve dosyaların cihazında kalır. Uygulamanın kaç kişi tarafından kullanıldığını görmek için yalnızca rastgele bir cihaz kimliği, platform, açılış biçimi, seçtiysen okul ya da şehir ve sınıf düzeyi anonim olarak sayılır. Ayrıntılar: lexodak.com/gizlilik.html

ÖNEMLİ NOTLAR
Lex Odak resmî bir kurum değildir; ÖSYM, HMGS, Adalet Bakanlığı ya da herhangi bir üniversite ya da kamu kurumuyla bağlantısı yoktur. Uygulamadaki sorular, açıklamalar, şablonlar ve özetler eğitim amaçlıdır, hukuki danışmanlık değildir. Mevzuat değişebilir; esas alınması gereken her zaman yürürlükteki resmî metindir.

İletişim: odak.lex@gmail.com
```

Doğrulama notları (metin kaynaklarla eşlendi):
- Mevzuat, favori/not, resmî metin bağlantısı, çevrimdışı: `index.html`, gizlilik.
- Sayaç süreleri (25/40/50, serbest, kendim ayarlayayım), Sıkı mod, arka plan sesi: `index.html`.
- Günlük test: `js/04-mantik.js` ("Günlük Test"); **ders testleri kapalı** (`js/09-ders-testleri.js`: `TESTLER_KAPALI=true`), bu yüzden metinde "ders testleri" yazılmadı, "test sayısı" iddiası yok.
- Klasik sınav + IRAC: `js/09-ders-testleri.js`, `klasik.json` (11 ders).
- Odak Okuma, kalem/fosforlu/şekil, özet, ML Kit: `index.html`, gizlilik.
- Takip: program, sınav takvimi, ders ortalaması, deneme neti, çalışma analizi: `index.html`.
- Ufuk/tapınak: `js/21-ufuk.js` (6 rütbe, seri), `js/24-tapinak.js` (5 Roma hukuku odası, sınav salonu).
- Cümlede "Ufuk" sekmesinin iç yüzü (rütbe/seri) değişirse metni sürüme göre bir kez gözden geçir.
- HMGS'nin resmî adı Hukuk Mesleklerine Giriş Sınavı'dır; metinde yalnız "HMGS" geçiyor ve resmî bağ olmadığı belirtiliyor. "En iyi", "1 numara", "garanti", fiyat/indirim ifadesi yok.
- Uygulamada gerçekten de olan ama metinde bilerek yazılmayan: "Molada bir dava çöz" (Lex Stack, harici GitHub Pages oyununa bağlantı). Mağaza metnine eklenmedi çünkü Android'de gösterilip gösterilmediği koddan net değil (açık nokta 4).

### 2.4 Kategori ve etiketler
- Uygulama/oyun: **Uygulama**. Ücretsiz. Kategori: **Eğitim**.
- Etiketler (Play'de "Etiketler" bölümünden en fazla 5; gördüğün liste farklıysa yakın olanı seç, listeyi bana yaz): Eğitim, Çalışma/Ders çalışma, Üretkenlik/Zaman yönetimi, Referans. Hukuk için doğrudan etiket olmayabilir; gördüğün seçenekleri bana yaz.

### 2.5 İletişim bilgileri
- E-posta: odak.lex@gmail.com
- Web sitesi: https://lexodak.com
- Telefon: isteğe bağlı, boş bırakılabilir.
- Gizlilik politikası URL'si: https://lexodak.com/gizlilik.html

---

## 3. Görseller

Depodaki hazırlar (`magaza/`):
- Uygulama simgesi: `lex-odak-play-ikon-512.png` (512×512). Play: 512×512 PNG, ≤1 MB.
- Öne çıkan grafik: `lex-odak-tanitim-1024x500.png` (1024×500). Play: tam 1024×500, PNG/JPEG.
- Ekran görüntüsü: `s-calisma.png` (780×1690), `s-mevzuat.png` (780×1690).
- Kontrol: 780×1690 oranı 9:19,5 (≈0,46). Play kuralı (yardım sayfası, doğrulanmadı, Console'da kontrol et): kenarlar 320–3840 px, uzun kenar kısa kenarın 2 katını aşmamalı (oran 9:16 ile 16:9 arası önerilir; 1690/780 = 2,17 > 2 olabilir). **Belirsiz**: Console bu iki görüntüyü reddederse 1080×1920 (9:16) olarak yeniden üret ve hatayı bana yaz.
- Telefon için en az 2 ekran görüntüsü gerekli; 4–8 önerilir. Tablet (7" ve 10") ekran görüntüsü zorunlu değil ama tabletlerde öne çıkma için önerilir.

Eksik; çekilmesi önerilen 4–6 ekran (telefonda, tercihen 1080×1920):
1. Çalışma sekmesi, sayaç çalışırken (gündüz).
2. Kütüphane: dolu raf (3–4 ders, dosyalar), gündüz.
3. Odak Okuma: kalem ve fosforlu not alınmış bir sayfa (telifsiz örnek belge).
4. Takip: haftalık program veya İstatistik grafiği (demo veriyle).
5. Ufuk: rütbe/seri ekranı ve ya tapınak ana salonu.
6. Gece modu: Çalışma ya da Mevzuat sekmesi, koyu tema.
- Gece/gündüz dengesi: 4 gündüz, 2 gece.
- **Gerçek üniversite logosu görünmemeli**: okul rozetini boş bırak ya da varsayılanda çek; kendi resmin dışında rozet yükleme. Uygulama üniversite logosu sunmuyor (kosullar.html md. 4), ekran görüntüsünde "başlıkta fakülte adı" görünüyorsa gerçek bir üniversite adı yerine seçimi boş bırak.
- Ekran görüntüsünde gerçek ders notu/telifli kitap sayfası olmasın; örnek içerikte kişisel veri olmasın.

---

## 4. Yükleme ve test sırası

1. **AAB**: yükleme anahtarı (`LEX_UPLOAD_*` dört gizli değer) GitHub'a eklendikten ve `[apk]` derlemesi yapıldıktan sonra Actions artifact'ı **`lex-odak-aab-play`** olacak. `lex-odak-aab-deneme` Play'e yüklenemez (geçici anahtar). Artifact 30 gün saklanır; zip içinden `.aab` çıkar.
2. Play Console > Uygulama oluştur: ad Lex Odak, Türkçe, Uygulama, Ücretsiz; bildirimleri kabul et.
3. Play App Signing: AAB'yi ilk yüklerken **Google'ın uygulama imzası anahtarı (varsayılan)** ile devam et. Kendi yükleme anahtarını yedekle (kaybolursa güncelleme yapamazsın).
4. Bölüm 1 (Uygulama içeriği) ve bölüm 2 (mağaza kaydı) tamamlanmadan test kanalı yayına gönderilemez; sırayla bitir.
5. Test > Kapalı test > yeni kanal: AAB yükle, sürüm notu yaz, ülke **Türkiye**.
6. Testçi listesi: **Google Grubu** `mf-odak-test@googlegroups.com` (MF Odak ile aynı grup; aynı geliştirici hesabı). Testçi bağlantısını **kapalı kanal incelemesi geçmeden paylaşma** (MF Odak notu).
   - Not: aynı grup iki uygulamanın testçisi olur; aynı kişiler iki uygulamayı ayrı ayrı katılım bağlantısıyla kurar. İki ayrı kişi sayısı gerekmez, ama Play'in 12 testçi sayımı muhtemelen uygulama bazındadır (doğrulanmadı; Console'da Lex Odak kanalındaki sayıya bak); bir uygulamaya katılım bağlantısına tıklamayan kişi Lex'te sayılmaz. Kendi testçilerine "Lex Odak bağlantısına da tıkla" de.
7. 12 testçi, kesintisiz 14 gün (hedef 15–20; birkaç günde bir uygulamayı açsınlar). Test süresince hata düzeltmelerini yeni sürüm olarak yükle (sürümde versionCode artmalı; Actions bunu otomatik yapıyor).
8. 14 gün dolunca Console'da "Üretime başvur" formunu doldur (testçi geri bildirimi, uygulama hazırlığı soruları). Onaydan sonra üretim > yeni sürüm > Türkiye > yayına al.
9. Android 10 / 13 / 14+ cihazlarda temiz kurulum, çevrimdışı açılış, bildirim, Belgeler/Lex Odak dosyası, ML Kit okuma son testini kapalı test sürerken yap (devir notu madde 9).

---

## Açık noktalar (karar/doğrulama gerekiyor)
1. **Anonim sayaç zorunlu mu kalacak**: şimdilik kullanıcı kapatamıyor. "İsteğe bağlı sayaç anahtarı" eklenirse Veri güvenliği'nde 3 kalem "isteğe bağlı" olur; eklenmezse "zorunlu" kalır ve form bu şekilde doğru. (Devir 1b/6.1)
2. **Okul/şehir "Diğer bilgiler" mi, "Yaklaşık konum" mu**: önerim "Diğer bilgiler"; temkin için ikisini de işaretlemek mümkün.
3. **Uygulama adı**: A (`Lex Odak`) önerildi; "Hukuk" anahtarlı B/C arama için faydalı olabilir.
4. **"Molada bir dava çöz" (Lex Stack) bağlantısı**: uygulamadan harici siteye (mustafaktoriyel-11.github.io/lawris) çıkıyor. Android'de görünüp görünmediği kodda net değil; görünüyorsa kullanıcı verisi gitmiyor ama dış bağlantı olarak mağaza metnine yazılmadı. Gizlilik metninde de geçmiyor, kararla ekle ya da ekleme.
5. **Ekran görüntüsü oranı**: `s-calisma.png`/`s-mevzuat.png` (780×1690) Console'da kabul edilir mi, denemeden kesin değil.
6. **Veri güvenliği amaç kutuları** (özellikle ML Kit Teşhis için): Console'da gördüğün seçenekleri ve MF Odak'ta işaretlediklerini bana yaz, birlikte eşleyelim.
7. **Etiket listesi, yaş/IARC anket soru sırası, "alarm/hatırlatıcı" formu**: Play Console'da gördüğün seçenekleri bana yaz.
8. **Gizlilik metni**: 1b'deki 8 madde 8 Aralık güncellemesinde (gizlilik.html 8 Aralık tarihli) büyük oranda düzelmiş görünüyor; kalan fark: Ayarlar'da "kayıtlarımı silme isteği" bağlantısı kodda var mı kontrol edilmedi (bu işte koda dokunulmadı). Play yalnız web silme URL'sini ister (hazır), uygulama içi bağlantı zorunlu değil.
