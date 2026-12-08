# Lex Odak: Play Console formları (telefonda adım adım)

Hazırlandı: 8 Aralık 2026 · v324 APK bilgisine göre · paket `com.lexodak.app` · kapalı test bütün ülkeler (testçiler dış servisten), üretim ülkeleri sonra · Kategori Eğitim.
MF Odak'ın girilmiş beyanlarıyla (`odak/PLAY-DEVIR.md` bölüm 3) tutarlı tutuldu; fark olan yerler "MF Odak ile" diye işaretli.
Emin olmadığım yerlerde "Play Console'da gördüğün seçenekleri bana yaz" notu var, uydurma yok.

---

## 1. Uygulama içeriği (Politika > Uygulama içeriği)

### 1.1 Gizlilik politikası
- URL: `https://lexodak.com/gizlilik.html`
- Sayfa 8 Aralık 2026 güncellemesiyle anonim sayacı, İndirilenler/Lex Odak klasörünü ve silme yolunu anlatıyor. Göndermeden önce bu URL'nin açıldığını telefonda bir kez kontrol et.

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

### 2.1 Uygulama adı (≤30) — KARAR VERİLDİ
- **`Lex Odak: Hukuk Çalışma`** (23 karakter). Play meta veri politikası: ad içinde "en iyi", "ücretsiz", emoji, simge yok; bu ad uyumlu.
- Elenenler: `Lex Odak` (yalnız marka), `Lex Odak - Hukuk Öğrencisi`.

### 2.2 Kısa açıklama (≤80) — KARAR VERİLDİ
- **`Hukuk fakültesi ve HMGS çalışması için mevzuat, test ve odak sayacı`** (67 karakter, Python ile sayıldı). Play'in kendi sayacıyla bir kez daha bak.
- Elenenler: A (`Hukuk öğrencileri için mevzuat, test, odak sayacı ve çalışma takibi`), B (`Mevzuat, günlük test, odak sayacı ve takip: hukuk öğrencisinin çalışma aracı`).

### 2.3 Uzun açıklama (≤4000; aşağıdaki metin 3703 karakter, Python ile ölçüldü)

Kopyalanacak metin (Türkçe, emoji yok):

```
Kanun metinleri, günlük test, odak sayacı ve ders notların tek yerde. Lex Odak, hukuk fakültesi öğrencileri ve HMGS'ye hazırlananlar için ücretsiz bir çalışma uygulamasıdır. Üyelik ve reklam yok.

MEVZUAT
Anayasa, Medeni Kanun, Borçlar Kanunu, Ceza Kanunu ve usul kanunları dahil 25 temel kanunun metni uygulamanın içinde. Bir kez indirildikten sonra internet olmadan da açılır. Ana listede kanun adı, konu ya da madde numarasıyla ara (örneğin "tck 85"); açtığın kanunun içinde de arama yapabilirsin. Maddelere favori ve not ekleyebilir, her kanunda resmî metne (mevzuat.gov.tr) geçebilirsin. Her kanunun son kontrol tarihi yanında yazılıdır.

ODAK SAYACI
Odak turlarıyla çalış: 25, 40 ya da 50 dakika, serbest kronometre ya da kendi süren. Mola ve uzun mola kendiliğinden gelir. Çalıştığın dersi seç; süre bitince alarm sesi çalar, telefon sessizdeyken de titrer ve ekran kapalıyken de haberin olur. Tamamladığın turlar domates olarak görünür. Başka sekmeye geçince küçük bir sayaç çalışma ekranına dönmeni kolaylaştırır. İstersen Sıkı mod ile uygulamadan çıkarsan turun geçersiz sayılmasını seç. Arka plan sesi seçenekleri var.

GÜNLÜK TEST VE KLASİK SINAV
Her gün sınıfına göre hazırlanmış kısa bir test çöz. Kütüphane sekmesinde ders ders klasik sınav soruları, IRAC çözümleriyle birlikte yer alır.

KÜTÜPHANE VE ODAK OKUMA
Ders notlarını, PDF'lerini ve tahta fotoğraflarını derse göre rafa ekle. Odak Okuma (Beta), PDF'ten Kısa, Orta ve Uzun özet çıkarır. Özet yeni cümle yazmaz; kitaptaki cümleleri sayfa numarasıyla gösterir. Kısa özet sınavdan önce hızlı bir tekrar kâğıdıdır. Kalemle altını çizdiğin satırlar özette önem kazanır. Özet kavramlar, şartlar, istisnalar, kararlar, görüşler ve örnekler gibi ayrı bölümlere ayrılır; öne çıkan kanun maddeleri ayrıca listelenir. Taranmış sayfalardan cihaz üstünde metin okuma desteklenir. Özeti PDF olarak indirebilirsin.
Belgelerin üzerine kalemle yaz, fosforla, altını çiz, şekil ekle; silgi ve kementle seçme araçları var. İki parmakla yakınlaştırabilir, gece okuma ile koyu zeminde okuyabilirsin. Dosyaların yalnızca telefonunda kalır; yedek alıp geri yükleyebilirsin.

TAKİP
Haftalık programını kur, sınav takvimini ekle, ders ortalamanı hesapla. Çalışma sürelerini ders ve gün bazında istatistik sekmesinde gör, deneme netlerini kaydet. İstersen kısa bir çalışma analizi al.

HUKUKÇUNUN UFKU
Günlük testi çözdükçe sütunlu bir yolda ilerlersin. Seri tutar, 6 rütbe kazanırsın: Petitor'dan başlayıp Advocatus, Iudex ve Iurisconsultus gibi Roma hukukundan gelen unvanlara yükselirsin. Yolun sonundaki tapınakta Roma hukuku odalarını gez: XII Levha Salonu, Praetor'un Mahkemesi, Hukukçular Kütüphanesi, Iustinianus Odası ve Miras Odası. Her odada kısa metinler ve sorular var; Sınav Salonu'nda bütün odalardan sorularla kendini sına. Kış aylarında sahneye kar yağar, yılbaşı döneminde sahne ve ezgi yılbaşına göre değişir. İstersen yolculuk ezgisini aç.

GÖRÜNÜM
Gece modu, yazı boyutu ve yazı tipi seçenekleri, okul rozeti (istersen kendi resmini ekleyebilirsin) ve ders listesi düzenleme.

GİZLİLİK
Çalışma kayıtların, notların ve dosyaların cihazında kalır. Uygulamanın kaç kişi tarafından kullanıldığını görmek için yalnızca rastgele bir cihaz kimliği, platform, açılış biçimi, seçtiysen okul ya da şehir ve sınıf düzeyi anonim olarak sayılır. Ayrıntılar: lexodak.com/gizlilik.html

ÖNEMLİ NOTLAR
Lex Odak resmî bir kurum değildir; ÖSYM, HMGS, Adalet Bakanlığı ya da herhangi bir üniversite ya da kamu kurumuyla bağlantısı yoktur. Uygulamadaki sorular, açıklamalar, şablonlar ve özetler eğitim amaçlıdır, hukuki danışmanlık değildir. Mevzuat değişebilir; esas alınması gereken her zaman yürürlükteki resmî metindir.

İletişim: odak.lex@gmail.com
```

Doğrulama notları (metin kaynaklarla eşlendi; 8 Aralık 2026):
- Mevzuat: 25 kanun = `mevzuat/index.json` (`index` dizisi 25 kayıt: AY, TMK, TBK, TTK, TCK, CMK, HMK, İİK, İYUK vb.), son kontrol tarihi alanı `kontrol` aynı dosyada. Ana liste araması (kanun adı, konu, "tck 85" biçimi madde no) `js/08-mevzuat.js` ve `index.html` (`mv-ara` yer tutucusu); kanun içi arama `mv-ic-ara`. Favori/not, resmî metin bağlantısı, çevrimdışı: `index.html`, gizlilik.
- Sayaç süreleri (25/40/50, serbest, kendim ayarlayayım), Sıkı mod, arka plan sesi: `index.html`, `js/03-cekirdek.js`. Alarm sesi `ses/alarm/lex-alarm.m4a`; sessiz modda, arka planda ve ekran kapalıyken titreşim `js/03-cekirdek.js` (LexTitresim eklentisi, Android; satır ~276-300); kilit ekranında zil `index.html` (Sıkı mod yardım metni). Domates: `#pm-domates`, tur sayacı `js/03-cekirdek.js`. Mini sayaç: `js/16-mini-sayac.js`. İstatistik sekmesi: `index.html` (Takip > Program | İstatistik).
- Günlük test: `js/04-mantik.js`, `veri/ufuk.json` (sınıf alanı); **ders testleri kapalı** (`js/09-ders-testleri.js`: `TESTLER_KAPALI=true`), bu yüzden "ders testleri" ve test sayısı iddiası yok. Klasik sınav + IRAC: `js/09-ders-testleri.js`, `klasik.json` (11 ders).
- Odak Okuma: Kısa/Orta/Uzun, Kısa'nın tekrar kâğıdı mantığı, bölümler (kavramlar, şartlar, istisnalar, kararlar, görüşler, örnekler, ilgili maddeler), "Öne çıkan kanun maddeleri": `js/12-kutuphane.js` (SB_BOL ~satır 2678; Kısa yorumu ~3232; ~3357); kalemle altı çizili satırlar özette önem: `js/12-kutuphane.js` (~2896-3071), `ozet.js` (~2339, 2445); cihaz üstü ML Kit metin tanıma: `js/12-kutuphane.js` (~2876); PDF indirme, gece okuma, iki parmakla yakınlaştırma (özet görüntüleyici ve belge): `js/12-kutuphane.js` (~796, ~3437, ~3752-3761, ~3899); "Özet yeni cümle yazmaz, kitaptaki cümleleri sayfa numarasıyla gösterir": "Odak Okuma nedir?" metni (~3439). Araçlar kalem/fosforlu/altını çiz/boya/şekil/damga/silgi/seç (kement): `index.html` (satır ~764-771), `js/12-kutuphane.js`. "Beta" etiketi: `index.html`, `js/12-kutuphane.js` (~627).
- Takip: program, sınav takvimi, ders ortalaması, deneme neti, çalışma analizi: `index.html`.
- Ufuk: `js/21-ufuk.js` (6 rütbe: Petitor, Studiosus Iuris, Advocatus, Iudex, Iurisconsultus, Sacerdos Iustitiae; seri; "her gün bir levha (set)" = günlük test), `js/24-tapinak.js` + `veri/tapinak.json` (5 Roma hukuku odası: XII Levha Salonu, Praetor'un Mahkemesi, Hukukçular Kütüphanesi, Iustinianus Odası, Miras Odası; ayrıca Sınav Salonu ve ana salon). Kış karı (1 Aralık-Şubat sonu), yılbaşı ezgisi (20 Aralık-6 Ocak) ve yılbaşı katmanları: `js/22-ufuk-sahne.js`; yolculuk müziği (varsayılan kapalı): `js/25-muzik.js`, `ses/ufuk/`. **Gizli ödül odası metne alınmadı** (`veri/tapinak.json`'daki gizli oda kapı/liste/sayaçta yer almıyor).
- Görünüm: gece modu, yazı boyutu/tipi, okul rozeti ve kendi rozet resmi (`lex-roz-sec`), ders listesi: `index.html`.
- Metinde yazılmayıp elenenler: "Molada bir dava çöz" (Lex Stack) bağlantısı (şu an gizli, açık nokta 4); kullanıcı sayısı/test sayısı gibi doğrulanamayan sayılar; Odak Okuma "4'te 3 isabet" iddiası (uygulamanın kendi test iddiası, mağaza metnine alınmadı).
- HMGS'nin resmî adı Hukuk Mesleklerine Giriş Sınavı'dır; metinde yalnız "HMGS" geçiyor ve resmî bağ olmadığı belirtiliyor. "En iyi", "1 numara", "garanti", fiyat/indirim ifadesi yok.
- Ufuk metni sürümle değişirse bir kez gözden geçir.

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
2. Play Console > Uygulama oluştur: ad Lex Odak: Hukuk Çalışma, Türkçe, Uygulama, Ücretsiz; bildirimleri kabul et.
3. Play App Signing: AAB'yi ilk yüklerken **Google'ın uygulama imzası anahtarı (varsayılan)** ile devam et. Kendi yükleme anahtarını yedekle (kaybolursa güncelleme yapamazsın).
4. Bölüm 1 (Uygulama içeriği) ve bölüm 2 (mağaza kaydı) tamamlanmadan test kanalı yayına gönderilemez; sırayla bitir.
5. Test > Kapalı test > yeni kanal: AAB yükle, sürüm notu yaz, ülke **bütün ülkeler** (testçiler dış servisten; 15–20 testçi hedefle, 14 gün aktif kullanım).
6. Testçi listesi: **Google Grubu** `mf-odak-test@googlegroups.com` (MF Odak ile aynı grup; aynı geliştirici hesabı). Testçi bağlantısını **kapalı kanal incelemesi geçmeden paylaşma** (MF Odak notu).
   - Not: aynı grup iki uygulamanın testçisi olur; aynı kişiler iki uygulamayı ayrı ayrı katılım bağlantısıyla kurar. İki ayrı kişi sayısı gerekmez, ama Play'in 12 testçi sayımı muhtemelen uygulama bazındadır (doğrulanmadı; Console'da Lex Odak kanalındaki sayıya bak); bir uygulamaya katılım bağlantısına tıklamayan kişi Lex'te sayılmaz. Kendi testçilerine "Lex Odak bağlantısına da tıkla" de.
7. 12 testçi, kesintisiz 14 gün (hedef 15–20; birkaç günde bir uygulamayı açsınlar). Test süresince hata düzeltmelerini yeni sürüm olarak yükle (sürümde versionCode artmalı; Actions bunu otomatik yapıyor).
8. 14 gün dolunca Console'da "Üretime başvur" formunu doldur (testçi geri bildirimi, uygulama hazırlığı soruları). Onaydan sonra üretim > yeni sürüm > ülke seçimi (karar sonra) > yayına al.
9. Android 10 / 13 / 14+ cihazlarda temiz kurulum, çevrimdışı açılış, bildirim, İndirilenler/Lex Odak dosyası, ML Kit okuma son testini kapalı test sürerken yap (devir notu madde 9).

---

## Açık noktalar (karar/doğrulama gerekiyor)
1. **Anonim sayaç zorunlu mu kalacak**: şimdilik kullanıcı kapatamıyor. "İsteğe bağlı sayaç anahtarı" eklenirse Veri güvenliği'nde 3 kalem "isteğe bağlı" olur; eklenmezse "zorunlu" kalır ve form bu şekilde doğru. (Devir 1b/6.1)
2. **Okul/şehir "Diğer bilgiler" mi, "Yaklaşık konum" mu**: önerim "Diğer bilgiler"; temkin için ikisini de işaretlemek mümkün.
3. ~~Uygulama adı~~: karar verildi, `Lex Odak: Hukuk Çalışma` (bölüm 2.1).
4. **"Molada bir dava çöz" (Lex Stack) bağlantısı**: uygulamadan harici siteye (mustafaktoriyel-11.github.io/lawris) çıkıyor. Android'de görünüp görünmediği kodda net değil; görünüyorsa kullanıcı verisi gitmiyor ama dış bağlantı olarak mağaza metnine yazılmadı. Gizlilik metninde de geçmiyor, kararla ekle ya da ekleme.
5. **Ekran görüntüsü oranı**: `s-calisma.png`/`s-mevzuat.png` (780×1690) Console'da kabul edilir mi, denemeden kesin değil.
6. **Veri güvenliği amaç kutuları** (özellikle ML Kit Teşhis için): Console'da gördüğün seçenekleri ve MF Odak'ta işaretlediklerini bana yaz, birlikte eşleyelim.
7. **Etiket listesi, yaş/IARC anket soru sırası, "alarm/hatırlatıcı" formu**: Play Console'da gördüğün seçenekleri bana yaz.
8. **Gizlilik metni**: 1b'deki 8 madde 8 Aralık güncellemesinde (gizlilik.html 8 Aralık tarihli) büyük oranda düzelmiş görünüyor; kalan fark: Ayarlar'da "kayıtlarımı silme isteği" bağlantısı kodda var mı kontrol edilmedi (bu işte koda dokunulmadı). Play yalnız web silme URL'sini ister (hazır), uygulama içi bağlantı zorunlu değil.
