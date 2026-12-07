# Ufuk yol müziği (ses/ufuk/yol-ezgi.m4a) — üretim araçları

Örnek kütüphanesi: **VSCO-2 Community Edition** (CC0, ticari kullanım serbest) — https://github.com/sgossner/VSCO-2-CE
Depoya eklenmez (birkaç GB); yalnız kullanılan klasörler indirilir:

```
git clone --filter=blob:none --no-checkout --depth 1 https://github.com/sgossner/VSCO-2-CE vsco
cd vsco && git sparse-checkout set --no-cone "/Strings/Violin Section/susVib/" "/Strings/Violin Section/Spic/" \
  "/Strings/Cello Section/susvib/" "/Strings/Cello Section/spic/" "/Strings/Cello Section/pizzT/" "/Strings/Viola Section/susvib/" \
  "/Strings/Solo Contrabass/SusVib/" "/Strings/Solo Contrabass/Pizz/" "/Strings/Harp/" "/Brass/F Horn/sus/" \
  "/Woodwinds/Flute/susvib/" "/Woodwinds/Flute/expvib/" "/Woodwinds/Clarinet/susLong/" "/Woodwinds/Oboe/Vib/" \
  "/Percussion/Timpani/" "/VSCO 1 Percussion/drums/other/ethnic/giant/" "/VSCO 1 Percussion/drums/bass/" \
  "/Percussion/susCymb1-cresc-*" "/Percussion/gongHit_*" && git checkout HEAD
```

Betiklerdeki yollar `/home/claude/muzik/` altını varsayar (vsco/, indeks.json, skor.json); başka yerde çalıştırırken düzenle.

1. `python3 indeks.py` — her örneğin gerçek perdesini ölçer → indeks.json (VSCO adlarında oktav bir eksik yazılı; harp hariç).
2. `python3 yol_orkestra.py çıktı.wav` — skor.json'daki ezgi/akorlardan (eski FluidR3 sürümünden pYIN ile çıkarıldı, D Dorian'a oturtuldu) orkestrayı çalar, salon yankısı ekler, kuyruğu başa katlar.
   Uzunluk tam 6675108 örnek (js/25-muzik.js DONGU ile aynı; değiştirme).
3. `ffmpeg -i çıktı.wav -c:a aac -b:a 112k ses/ufuk/yol-ezgi.m4a` ve sw.js'te MUZIK önbellek adını bir artır.

Düzen (74 ölçü, 3/4, 88 BPM): 0–3 giriş (çello/kontrbas, harp) · 4–19 flüt teması · 20–35 korno + çello spiccato + el davulu ·
36–51 obua sakin ara · 52–67 tutti doruk (keman+korno, timpani, zil, gong) · 68–73 flütle başa dönüş.
Pes katman: bölüm girişlerinde, B/D'de her 4 ölçüde bir ve 60–67 boyunca kontrbas D1–G1 + bas davulu (telefon hoparlörü için çello bir oktav üstte).

## Tapınak müziği (ses/ufuk/tapinak.m4a)
`python3 tapinak.py çıktı.wav` (ortak sampler `_ortak_tap.py`, yol_orkestra.py'nin baş kısmından türetildi; ek olarak `"/Percussion/BellTree_*"` indir).
Yol ezgisinin (4–19. ölçüler) yarı hızda çeşitlemesi: çello ezgi, ikinci turda kısık kemanlar oktav üstte; org gibi viyola/keman pedi,
sürekli kontrbas D1 (+ çello D2), tek tük harp, gong/çan ağacı/timpani rulosu; ~4,5 sn salon yankısı. 18 yavaş ölçü = 3247364 örnek
(js/25-muzik.js UZUN.tapinak ile aynı). Düzey: yol müziğinden ~1,5 dB kısık (mono RMS -22 dBFS).

## Rütbe töreni fanfarı (ses/ufuk/toren.m4a)
`python3 toren.py çıktı.wav` (ek indirme: `"/Brass/Trumpet/sus/" "/Brass/Tenor Trombone/sus/" "/Strings/Violin Section/Trem/"`, sonra indeks'e tp/tbn/vln_trem eklenir).
22 sn, bir kez çalar: 1,25 sn timpani rulosu → trompet+korno fanfarı (Re–La–Re çağrısı, yol temasının Sol–La–Si yükselişi), trombon akorları,
keman tremolo, çello itişi, akor değişimlerinde timpani → 12. vuruşta Re majör tutti (Dorian'dan pikardi), gong, bas davulu, zil kabarması,
harp glisandosu; son 3 sn sönüm. Düzey: mono RMS ≈ -19 dBFS (ilk 16 sn).

## Alarm sesi adayları (lex-alarm-A-fiat, lex-alarm-B-ufuk)
`python3 alarm.py [çıktı_klasörü] [--yayin]` (--yayin: seçilen B adayını ses/alarm/lex-alarm.m4a ve android-ayar/res/raw/lex_alarm.ogg olarak da yazar); (varsayılan /home/claude/alarm; VSCO yolu için `VSCO=...`). Yalnız numpy+scipy+ffmpeg gerekir (örnekleri ffmpeg çözer), indeks.json gerekmez; perde kendi içinde ölçülür.
Ek indirme: `"/Percussion/Glock/" "/Percussion/Timpani/Timpani*" "/Miscellania Raw/Misc 1/vibraring*" "/Strings/Harp/" "/Brass/F Horn/sus/"` (VSCO'da tubular çan/crotale yok; tunç çan yerine vibraring örneği Re'ye perdelenir).
Her biri 2,85 sn, tepe ≈ -1 dBFS, son 0,35 sn sönüm; çıktı .m4a (AAC 128k, uygulama içi) + .ogg (libvorbis q5, Android bildirim kanalı).
A "Fiat iustitia": FI-at ius-TI-tia ritmi (Re5 La4 Si4 Fa#5 Re5, çan + glockenspiel oktav üstte), sonda korno+harp Re majör, hafif timpani. B "Ufuk motifi": yol temasının 4–8. ölçüsü (La Sol La Si Do Si) harp+çan, sonda Re majör (pikardi) + yumuşak korno.
