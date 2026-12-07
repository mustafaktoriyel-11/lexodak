# Lex Odak: Android yayın hazırlığı (devir notu)

Tarih: 7 Aralık 2026 · Son web/APK sürümü: **v283**

## SONRAKİ OTURUM: Play Store yayın hazırlığı
(A) performans taraması v278'de bitti (aşağıda). Sıradaki iş **(B) Play Store yayın hazırlığı**: aşağıdaki "Yayından önce yapılacaklar" listesi, ilk adım yükleme anahtarı.
**Önce Mustafa'ya sor (telefon denemeleri, v280):** kement (Seç), kalem açıkken iki parmakla zum, kalem açıkken avuç koruması (gezinme tuşları gizli, geri tuşu yutuluyor), Kütüphane'ye kaydırarak giriş ve çıkış (v281 + v283), Ayarlar'daki sürüm yazısı ve gizli Deneme modu (v282), v263 "(2)" dosya adı, v265/v267 Kısa özet çıktısı.

### Ekip ve kota kuralı (Mustafa'nın isteği)
- İş **Sonnet ve Haiku alt ajanlarıyla ortak** yapılır; kota tüketimi makul kalmalı.
- **Haiku:** mekanik işler. Dosya boyutu/istek listesi çıkarma, grep taramaları, `sw.js` DOSYALAR ile diskteki dosyaları karşılaştırma, kullanılmayan CSS seçicisi/JS fonksiyonu adayı listeleme.
- **Sonnet:** ölçüm ve uygulama. Playwright ile açılış/sekme geçişi ölçümleri, belirli bir dosyada net tarif edilmiş optimizasyonu uygulama ve test etme.
- **Opus (ana oturum):** neyin optimize edileceğine karar, riskli değişikliklerin (özet motoru, Ufuk sahnesi, tapınak) gözden geçirilmesi, sonuçların Mustafa'ya özeti.
- Ajanlara dar ve kendi içinde tam görev verilir (dosya yolu, ölçüt, bitti tanımı). Aynı dosyaya iki ajan aynı anda dokunmaz. Kullanıcı araya girerse yarım kalan değişiklik `git checkout` ile geri alınır.

### (A) Performans taraması: bakılacaklar
Bilinen boyutlar (v277): `js/12-kutuphane.js` 237 KB, `ozet.js` 244 KB, `css/uygulama.css` 292 KB, `index.html` 84 KB, `lib/jspdf.umd.min.js` 420 KB, `lib/pdf-lib.min.js` 525 KB, `img/` 2.2 MB, `ses/` 5.5 MB (müzik ayrı önbellekte, ilk çalışta iner).
1. **Açılış:** ilk boyama ve etkileşime hazır olma süresi (orta seviye Android profili, CPU yavaşlatma 4x). `index.html` içindeki 27 `<script>`ten hangileri açılışta gerekmiyor (jspdf/pdf-lib yalnız PDF üretiminde, tapınak/Ufuk yalnız o sekmede) → gerektiğinde yükleme (lazy) adayı.
2. **Service worker:** `DOSYALAR` ön önbelleği ilk kurulumda ne kadar indiriyor; büyük ama nadir kullanılan dosyalar (tapınak görselleri, PDF kütüphaneleri) ön önbellekten çıkarılıp ilk kullanımda önbelleğe alınabilir mi. APK içinde dosyalar zaten yerel, bu yüzden asıl kazanç web tarafında.
3. **Çalışma anı:** Ufuk sahnesi (SVG katman + kar/fişek canvas), tapınak (alev/yansıma animasyonları, kar canvas), kadran sayacı. Görünmezken (sekme değişince, `document.hidden`) tüm `requestAnimationFrame` döngüleri ve `setInterval`'ler duruyor mu? Bellek sızıntısı: odalar/sekmeler arasında gidip gelince dinleyici ve canvas birikiyor mu?
4. **Özet motoru:** büyük PDF'te işçi (`ozet-isci.js`) süresi ve ana iş parçacığının donup donmadığı. Motor mantığına dokunulmaz, yalnız ölçülür.
5. **CSS:** 292 KB'ın ne kadarı kullanılmıyor (Chrome coverage). Silme yalnız kesin kullanılmayan seçicilerde ve ekran görüntüsü karşılaştırmasıyla.
6. **Görseller:** webp kalite/boyut, ekrandan büyük görsel var mı.
7. **Android kabuk:** APK boyutu, WebView açılış süresi, ML Kit modelinin APK'ya etkisi.
Kural: her optimizasyondan önce ve sonra ölçüm; görünür bir fark yoksa değişiklik yapılmaz. Ekran görüntüsüyle görsel gerileme kontrolü. Her yayın `[apk]` ile.

### Not
- Önceki oturumun çalışma dosyaları (`/home/claude/ozet-test/`, `/home/claude/tabularium/`, müzik araçları) yeni oturumda olmayabilir. Playwright testi için: `python3 -m http.server 8121` + `/usr/bin/google-chrome`, localhost dışı istekler `route.abort` ile kesilir. Tarih denemesi: localStorage `lex-tarih-dene = 'YYYY-MM-DD'`.
- Mevsim takvimi (`LEX_MEVSIM`): kış 1 Ara–Şub sonu (yolda ve Tabularium'da kar), yılbaşı müziği 20 Ara–6 Oca, alınlıkta yıl 28 Ara–6 Oca, fişek 31 Ara–2 Oca.

## Durum özeti
- Repo: `mustafaktoriyel-11/lexodak` (public). Web sürümü kökte (lexodak.com), Android sürümü Capacitor 8.6 kabuğu.
- Odak Okuma (özet motoru `ozet.js` + `ozet-isci.js`) bitmiş kabul edildi. **Motor iyileştirmesi durduruldu.** Yalnız kullanıcıdan gelen gerçek hata raporlarıyla dokunulacak.
- Son eklenenler (v261): Odak Okuma'da iki parmakla yakınlaştırma (panelde açınca tam ekran o yakınlıkta açılır, tam ekranda %100–300), gece okuma düğmesi (ay/güneş; sayfalar koyu zemin, tercih saklanır).

## 6 Aralık akşamı yapılanlar (v262–v265) — yeni oturum buradan devam eder
- **v262** Odak Okuma: İndir düğmesi durum gösterir (dönen halka → yeşil tik / kırmızı), panel açıkken `bildir()` mesajı panel üstünde `lex-tost` olarak çıkar (eskiden alttaki sayfada kalıp görünmüyordu). Hazırlanırken yükleme ekranı dikey ortada, altında cübbeli aslan (`#mf-aslan`) konuşma balonuyla sırayla cümle söyler (`SB_ASK_S`).
- **v263** `LEX_DOSYA_KAYDET`: Android 11+ önceki kurulumdan kalan aynı adlı dosyanın üzerine yazmıyor → dolu adda `ad (2).pdf`… dener; hepsi reddedilirse paylaşım penceresi, hata nedeni gösterilir. **Mustafa telefonda denemedi; ikinci indirmenin "(2)" ile kaydolduğu teyit edilmeli.**
- **v264** Motor son temizliği (`sonTemiz`/`yarimMi`, `sablon` → `sablon0` sarmalayıcı): yarım parça (virgül/;/:/noktasız biten) özetten çıkar, kenar paragraf no ("2621.") ve sona yapışık dipnot no ("…dır 2673.") atılır; m. 125, tarih, "sayılı" korunur.
- **v265** Kalemle altı çizili satırlar önem işareti: `sbCizgiBul` (koyu <200, dikey 1–2 px genişletme, ≥30·s px yatay koşu, kalınlık ≤12·s, s=W/1075), `sbCizgiSatir` (satır altı bandı, kapsama ≥%30). OCR sayfalarında (ML Kit/Tesseract) aynı tuvalden; metin katmanlı taranmış sayfalarda `sbCizgiKatman` sayfayı ~1400 px çizer (ilk 3 taranmış sayfada çizgi yoksa gerisine bakılmaz). Motor: `opts.cizgi` → `cizOran` (12 harflik parçalar), ≥%50 → +0.55 (`cizgiBonus`), ≥%25 → +0.3. Test: kullanıcının borçlar hukuku taraması s.4'te 12 çizili satır bulundu (107 ms, 2000 px). **Telefonda denenmedi**; Mustafa'dan aynı PDF'le Kısa/Orta çıktısını göndermesi istenmeli. Test PDF'i depoda değil (kural).
- **v266** Gerçek kullanıcı çıktısından (borçlar hukuku, Kısa/Orta/Uzun v263↔v265 kıyası): `yarimMi` artık harf+`*` ile bitenleri ("…yet*"), bağlaç/zarf-fiille biten "cümle"leri ("…ünlü olup.", "…ve.") ve kaynakça kırıntısıyla başlayanları ("66l vd.;", "211 vd.da", "565;") yarım sayar. `yarimAyikla`: atılan yarım öğenin hemen ardından gelen, aynı sayfada küçük harfle başlayan devamı da atılır ("…mameleki bir" + "zarar/tazminat şeklinde…"). `kararTemiz`: karar öğesinin başındaki kaynakça kırıntısı mahkeme adına kadar kesilir, mahkeme adı yoksa öğe çıkar. Açık kalan: "IV. … Benzer" başlığı "DAVALARLA İLİŞKİSİ:" devamı atıldığı için kesik görünüyor. Kısa özette ek bölümler (Kavramlar, Kararlar, Görüşler, Örnekler, İlgili maddeler) gövde kadar yer kaplıyor; kullanıcıyla konuşuldu.
- **v267** Kısa = tekrar kâğıdı. Arayüz (`sbGorunur`, `SB_KISA_KAPALI`): Kısa'da Tablolar, Kavramlar, Şartlar, İstisnalar, İlgili maddeler, Kararlar, Görüşler, Örnekler kapalı gelir ("Kısa özette kapalı · N öğeyi göster" ile açılır; açılmadıkça PDF/metin dışa aktarımına girmez). Gövde + "Öne çıkan kanun maddeleri" kalır. Motor: `sayimTuru` → "Bunlar; A, B ve C…" (liste) Kısa'da +0.4/diğer +0.2, "…üçe ayrılır", "şunlardır", "dört şartı vardır" (giris) +0.25/+0.12; seçimden sonra sayım çifti ayrılmaz (biri seçildiyse öteki eklenir, bütçenin ≤%10'u). Gerçek kitapla denenmedi; uçtan uca betik (`ozet_e2e.py`) bu oturumda tamamlanamadı (Tesseract yerel kopyası `/home/claude/tjs` yok, akış zaman aşımına düştü).
- **OCR kararı (6 Ara akşamı):** ML Kit'te kalınıyor. PP-OCRv5/Tesseract karşılaştırması yapılmadı; özet kalitesini bozan asıl şey OCR değil motor seçimiydi. Yayından sonra gerçek şikâyet gelirse yeniden bakılır.
- **v268** Görsel düzen (kullanıcıyla ekran görüntüleri üzerinden karar verildi):
  - Gece renkleri: Odak Okuma kart metni krem `#EBDFCB`, bölüm/grup başlıkları altın `#E8C77A`; PDF önizlemede gece süzgecine `sepia(.22)` (sıcak krem). PDF'te başlık/bölüm/grup yazısı `rgb(112,56,0)` koyu altın-kahve: gündüz PDF'te de böyle, gece ters çevrilince altına döner. Çalışma: sayaç rakamı altın, molada `#9FDCB8`; `.pm-ozet b` altın (dikkat: 1228. satırdaki ikinci `.pm-sure` kuralı da güncellendi).
  - Ufuk: başlık sahnenin sol üst köşesinde (`.uf-sahne .uf-bas` top 16, padding 0, h2 25px); gece başlık `#E8C77A`, üst satır `#C9A85E`.
  - Ufuk sahnesi (`22-ufuk-sahne.js` KATMAN içinde `<g class="uf-merdiven">`, sütun grubundan önce): kaide + 9 kalın iki tonlu basamak + 3B mermer korkuluklar (üst/iç/ön yüz), alt dış kenar en iç sütunların iç kenarında (±133). Gece kandilleri ve üst köşe ışıkları (`m-l*`, `m-l*k`, yalnız gece). Tapınak yeri/boyutu değişmedi (TY 640, TB 703). Kamera: `bs` üssü 1.6→1.3, `dy` `tt²`→`tt^1.25` (tırmanış son levhalara yayıldı). Yivli sütun denendi, beğenilmedi.
  - Telefonda denenmeli: son levhada yaklaşma/tırmanış hissi, tapınak kapısına dokunma.
- **v269** Gündüz sütun bozulmaları: vektör sütunlar ham görseldeki sütunları tam örtmüyordu (başlıklarda merkeze bakan yan yüz kanadı, gövdelerde merkez tarafında 2–4 px taşma). Her sütun başlığına `cl-k` yan yüz çokgeni eklendi, gövde şeritleri merkez tarafında `max(3, .035w)` genişletildi. **v270** tabanlar da düzeltildi: ham görselde torus daha geniş, plintin merkeze bakan yan yüzü var; her sütuna geniş torus dikdörtgeni + `cl-k` plint yan yüzü eklendi, plint dış tarafta `max(2, .022W)` genişletildi.
- **v271** Gece altın tonu `#E8C77A` (kum/bej kalıyordu) → `#EEC35A` daha doygun altın: sayaç, kayıt sayıları, Odak Okuma başlıkları, Ufuk başlığı.
- **v272** v270'teki taban düzeltmesi asimetrikti (torus ve plint yan yüzü merkeze kaymış, özellikle sağ öndeki sütunlar çarpık). Yeniden yapıldı: torus kendi merkezine göre simetrik ve görseldeki genişliği örtecek kadar geniş; plint iki yandan `.06W` genişletildi, taban yan yüz çokgeni yok.
- **v273** Kadran yazıları: sayaç rakamları Cinzel 600 (`css/yazi/cinzel-600-rakam.woff2`, yalnız rakam ve iki nokta, 1.6 KB), her karakter sabit genişlikli `.rk` hücresinde (`yazSure` 03-cekirdek.js; rakam .64em, iki nokta .26em) → sayaç kaymaz. Ders adı ve kadrandaki Roma rakamları/yazı Cormorant Garamond 600 (`cormorant-600-latin/ext.woff2`, ~20 KB, unicode-range). Gece ders adı mat altın `#C9A85E` (kullanıcının son kararı). OFL lisansları `css/yazi/`. Basılı tutunca yanlış seçim: `body` user-select none; giriş alanları, `.mv-m` madde metni, notlar, test açıklamaları, `.secilebilir` seçilebilir. Font gömme işi Sonnet alt ajanına yaptırıldı.
- **v274 Yılbaşı katmanları** (tarih kilitli, `LEX_MEVSIM` 22-ufuk-sahne.js): çanlı yol müziği 20 Ara–6 Oca (`ses/ufuk/yol-ezgi-yilbasi.m4a`; mevcut yol-ezgi + VSCO-2 glockenspiel, Nepal çanları, üçgen, çan ağacı; `muzik-arac/yilbasi_zil.py`, aynı uzunluk 6675108 örnek); alınlıkta Roma rakamıyla yıl ve aslanın 'Annus novus felix!' sözü 28 Ara–6 Oca; gece havai fişek 31 Ara–2 Oca (canvas `.uf-fisek`, sahne görseliyle ölçeklenir, sütunların arkasında, hareket azaltmada yok). Deneme: localStorage `lex-tarih-dene`='2026-12-31'.
- **v275 Ufuk kış teması yayında** (1 Ara–Şubat sonu, `kisMi()` → `LEX_MEVSIM.bugun()`, deneme tarihine uyar): vektör kar (sütun başlık/taban, basamak, korkuluk, çatı; `.uf-kar`), yağan kar canvas `.uf-kar-c`; gece kandilleri karın üstünde. Gündüz beyaz mermerde kar az seçilir (bilinen). `kis-temasi` dalı main'e birleştirildi.
- **v276 Tabularium (gizli ödül odası)**: tapınak sınavında ilk 10/10 → `lex-tapinak` kaydına `tab:{t:tarih}`; Sınav Salonu'ndaki defne nişi (e2) altın ışıldar (`.tp-defne`) ve Tabularium'a açılır. Ana salon listesinde yok, oda sayısına girmez. Görsel `img/tapinak/t08-tabularium.webp` (Gemini, waifu2x 2x dört örtüşmeli parça birleştirildi, 3600x2239). Nişteki bronz levhada perspektifle kazınmış yazıt (SINE ERRORE, Roma rakamıyla tarih, seri). Kartlar: bronz levhalar, Tabularium ve Forum, Onur levhan. `canli.alevler` ile meşale, kandil ve Forum'daki üç mangalda alev titremesi; `canli.yansima` (`.tp-yan`) levhalara düşen meşale ışığının titremesi. Seriye göre kapı açma fikrinden vazgeçildi, kapılar açık kalıyor.
- **v277 Tabularium'da kış**: Ufuk'taki kar temasıyla aynı dönem (Aralık–Şubat, `LEX_MEVSIM.kis()`). Kemerlerden görünen Forum'da çatılarda, zeminde ve denizlikte kar (`img/tapinak/t08-kis.webp`, görüntüden kenar algılamayla üretildi, üretici `/home/claude/tabularium/kis/yap.py`) ve yalnız açıklıklarda yağan kar (`.tp-kar` canvas, `t08-kis-maske.png` ile maskeli). Veri: `canli.kis={ust,maske,alan}`. Hareket azaltmada yalnız durağan kar.
- **v278 Performans taraması (A) ilk tur.** Ölçüm düzeni: `/home/claude/perf/sonnet/olc.py` (A–G bölümleri, `--only`, `--shots-tag`; oturum dosyası, yeni oturumda olmayabilir). Bulgular ve düzeltmeler:
  - `14-tablet.js` `sigdir`: telefonda (ve tablette sayaç dışı bölümlerde) yokken `classList.remove` çağrısı class mutasyonu üretip gövde gözlemcisini yeniden tetikliyordu → Ufuk/Mevzuat/Kütüphane/Program açıkken saniyede ~30 kez dönen sonsuz döngü (2 rAF + `06-dersler.js` gözlemcisi). Artık yalnız sınıf varsa siliniyor. Döngü sıfır.
  - `22-ufuk-sahne.js` kar/fişek: IntersectionObserver ilk bildirimde ikinci rAF zinciri başlatıyordu (kar 120/s) → `bas()` tek döngü koruması (60/s). Her Ufuk girişinde belgeye eklenen `visibilitychange` dinleyicisi eski sahneyi bellekte tutuyordu (giriş başına ~526 düğüm, 13 dinleyici; 20 turda +10.5k düğüm) → `BAGLI`/`temizle()` DOM'dan çıkmış sahnelerin dinleyici ve gözlemcisini bırakıyor. 20 tur sonrası artış 0.
  - `sw.js`: jsPDF + pdf-lib (945 KB) ön önbellekten çıktı; ilk PDF dışa aktarımında varsayılan kural önbelleğe alıyor. İlk kurulum 5.22 → 4.27 MB.
  - Ölçülüp dokunulmayanlar: açılış (soğuk FCP ~0.6 s, ılık ~0.24 s), sekme geçişi 20–115 ms, CSS'in %90'ı açılışta kullanılmıyor ama yalnız 30 KB çalışıyor (kazanç yok). testler/klasik.json'u ertelemek ölçülebilir fark vermedi, geri alındı. Her saniye çalışan 3 interval (`03-cekirdek.js:624`, `16-mini-sayac.js:38`, `25-muzik.js:217`) arka planda da sürüyor; maliyeti çok küçük.
  - Açık aday: tapınak odaları ilk açılışta 260–440 ms (görseller 3200–3600 px). Küçültme görsel kaliteye dokunduğu için kullanıcı kararı.
  - Kökteki `mevzuat.json` (4 MB, yalnız eski SW kuralı) ve Debussy m4a'ları (15 MB, web'de ağdan) APK'ya girmiyor (android.yml rsync exclude). Sorun yok.
- **v279 Kalem açıkken avuç koruması (Android).** `05-olcu.js`: `#kt-gor.ciz` (kalem açık) izlenir → `EkranDurum.sistemCubuk({gizli})`: sistem çubukları gizlenir, davranış `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` (kenardan kaydırınca geçici görünür, avuç dokunuşu tuşlara basmaz). Pay `MainActivity.sabitPay` ile dondurulur (web görünümü boyut değiştirmez; klavye payı yine uygulanır). Kalem açıkken geri tuşu/hareketi yutulur, "Kalem açık. Çıkmak için önce kalemi kapat." tostu. Kaynak: MF Odak `MfKilitPlugin` gizleme kodu. **Telefonda denenmeli.**
- **v280 Kalem: kement (Seç) ve kalem açıkken iki parmakla zum.** MF Odak `js/05-kutuphane.js`'ten aynen taşındı (Sonnet alt ajanı; Playwright ile Lex ve Odak'ta aynı 34 adım + zum testi geçti). Seç düğmesi `data-a="e"` Silgi'nin ardında; `SEC/secTemizle/secGeriYukle`, geri alma `{tur:'sec',n,snap}`. Renk: `:root --m-1e3bd6:#762B37` (Lex bordosu; Odak'ta vurgu rengi), hap `#4D1A22` / gece `#2A1015`. Zum: kalem yazarken, kalemden sonraki 800 ms içinde (`CZ.penT`, havadaki kalem de sayılır) ve temas yarıçapı >22 iken başlamaz; ölü bölge %6 / 12 px; kalem inince `pnIptal()`. Test betikleri `/home/claude/perf/kement/` (oturum dosyası). **Telefonda denenmeli.**
- **v281 Kütüphane'ye kaydırarak geçişte takılma** (alt tuşla geçiş sorunsuzdu). Kaydırmada raf iki kez baştan kuruluyordu (önizleme `MF_HAZIRLA` + varış `sayfa`), her seferinde `kbTek` bütün kitap adlarını 0,5 px adımlı döngüyle (her adımda yerleşim) yeniden sığdırıyordu; ResizeObserver ve Çözümlü Sınavlar kitabının tazelenmesi de birer kez daha. `rafCiz`: içerik aynıysa yeniden kurulmaz (`el._rafH`); `kbTek`: sonuç `KB_OLCU[ad|genişlik|pencere|gece]` ile saklanır, öğe aynı sonuçla duruyorsa dokunulmaz (yazı tipleri yüklenmeden saklanmaz). Ölçüm (CPU 4x): kaydırmada `kbTek` ~100 → ~7 ms, 50 ms'yi aşan kare 2–4 → 0–1 (diğer sekmelerle aynı). Ekran görüntüsü birebir aynı. Betik: `/home/claude/perf/opus/swipe2.py`.
- **v282 Sürüm yazısı + gizli Deneme modu.** Ayarlar'da Tamam'ın altında "Sürüm NNN" (`#ayar-surum`, sw.js'ten okunur; MF Odak'taki `ay-surum` gibi). 11 hızlı dokunuş (aralar <700 ms) → "Deneme modu" anahtarı görünür/gizlenir (`lex-gizli-anahtar`; gizlenince mod da kapanır). Mod açıkken (`lex-deneme`='1', olay `lex-deneme-degisti`): Ufuk'ta son rütbe (Sacerdos Iustitiae) ve maskotu (`21-ufuk.js` `deneme()` → `hesap().r` ve `kayitR()` = UST; rütbe kaydına yazılmaz, tören tetiklenmez); sayaçta "1 dk" çipi (mola 1 dk, uzun mola 3 dk; `03-cekirdek.js` `birDkAyarla`). Kapatınca gerçek rütbe ve 25 dk'ya döner. **Yayından önce Mustafa'nın telefonunda kapatılmalı.**
- **v283 Kütüphane kaydırma takılması (asıl sebep).** v281 JS tarafını düzeltti ama telefonda girişte ve çıkışta takılma sürdü. Sebep: `.kb-kap{backface-visibility:hidden}` `.kt-bk{perspective}` içinde → her kitap kapağı sürekli ayrı katman (rafta kitap sayısı kadar, köşe yuvarlatma maskeli); kaydırarak geçişte hepsi her karede yeniden birleştiriliyordu. Alt tuşla geçişte animasyon olmadığı için görünmüyordu. Artık yalnız `.kt-bk.yak/.ac` (kapak açılırken). Katman sayısı Kütüphane'de 15 → 8 (deneme rafında 7 kapak; diğer sekmelerle aynı). Raf ve kapak açılma animasyonu görüntüsü aynı. Denenip etkisiz bulunan: kaydırma sırasında sayfalara `will-change:opacity` (geri alındı).
- Kalem çizgisini silip yeniden OCR denendi: kazanç çok küçük, uygulanmadı.
- APK derlemesi Maven 429 ile düşerse kod sorunu değil: `gh run rerun <id> --failed`.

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
