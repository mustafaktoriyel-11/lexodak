# Özet motoru ölçüm araçları

Kitap sayfaları ve kullanıcının el yazısı özetleri telif/kişisel içerik olduğu için DEPOYA KONMAZ. Bunları çalışma klasörüne (ör. `ozet-test/`) koy; araçları oradan çalıştır.

- `olc.js`: metrik. geri = referans noktalarından en iyi kök örtüşmesi ≥0.5 olanların oranı; isabet = özet cümlelerinden ≥0.35 örtüşenlerin oranı (5 harflik kökler).
- `pdfkosu.mjs`: metinli/Adobe Scan PDF'leri pdfjs-dist 6.2.108 (legacy) ile okur, `sbYukseklikDuzelt` uygular, `OZ.sablon` çalıştırır, `pdfkosu.json` yazar.
  `REF=referans.txt KES=1 node pdfkosu.mjs kitap1.pdf kitap2.pdf` (KES=1: referansı `# --- KİTAP KESİTİ` satırında keser)
- `kosu.js`: tesseract TSV'lerinden (OCR yolu) aynı ölçüm. `REF=referans.txt node kosu.js <klasor> <sayfa> <olcek> 0.2`
- `ozet_e2e.py`: tarayıcıda uçtan uca test (Playwright; tesseract.js yerel kopyaya yönlendirilir). `python3 -m http.server 8121` ile depo kökü sunulmalı.

Yolları (pdfjs-dist, ozet.js, 12-kutuphane.js konumu) çalıştırmadan önce kontrol et.
- `alticizili.py` + `cizgibul.py`: altı çizili kitap taramasından referans üretir. Sayfaları `pdftoppm -r 150 -png kitap.pdf c`, kelime kutularını `tesseract c-NN.png t-NN -l tur tsv` ile hazırla; `python3 alticizili.py <klasör> > referans.txt`. Kalem çizgisi = ince, uzun yatay koşu (morfolojik açma); bir cümlenin %35'i çizili ise referans noktası olur.
