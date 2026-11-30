/*
 * Lex Odak - gunluk calisma bildirim metin motoru.
 * ES5, bagimlilik yok, DOM yok.
 *
 * window.LEX_BLD_METIN.uret(tur, v) -> { title: '...', body: '...' }
 *   tur: 'ara' (17:00 ogle sonrasi), 'aksam' (21:00 gun sonu), 'hafta' (pazar raporu)
 *   v:   { program, planDk, calisDk, dersler, haftaPlanDk, haftaCalisDk, uyum,
 *          seri, geride, enCok, gecenHaftaDk, gunAd, tohum }  (tum alanlar opsiyonel)
 * window.LEX_BLD_METIN.sure(dk) -> '0 dk' | '45 dk' | '1 sa' | '1 sa 25 dk'
 */
(function (global) {
  'use strict';

  var EMOJILER = ['⚖️', '📚', '✨', '🔥'];

  var ARA_BASLIK_PLAN = ['Lex Odak · Bugünün planı', 'Lex Odak · Öğleden sonra', 'Lex Odak · Bugünün durumu'];
  var ARA_BASLIK_YOK = ['Lex Odak · Öğleden sonra', 'Lex Odak · Küçük bir öneri', 'Lex Odak · Bir hatırlatma'];
  var AKSAM_BASLIK = ['Günün özeti', 'Lex Odak · Gün sonu', 'Bugünün özeti'];
  var HAFTA_BASLIK = ['Haftalık raporun hazır', 'Lex Odak · Haftalık rapor', 'Bu haftanın özeti'];

  var GOVDE_SINIR_AKSAM = 170;
  var GOVDE_SINIR_HAFTA = 220;

  function sayi(x) {
    x = Number(x);
    return (isFinite(x) && x > 0) ? Math.round(x) : 0;
  }

  function tamSayi(x) {
    x = Number(x);
    return isFinite(x) ? Math.floor(x) : 0;
  }

  // Tohumdan deterministik secim: gun degisince metin doner, ayni gun ayni metin kalir.
  function sec(liste, t, kayma) {
    var i = (Math.floor(t / 10) + (t % 10) * 3 + (kayma || 0)) % liste.length;
    return liste[i];
  }

  function emojiEkle(baslik, t) {
    if (Math.floor(t / 10) % 3 === 0) {
      return baslik + ' ' + EMOJILER[(Math.floor(t / 10) + t % 10) % EMOJILER.length];
    }
    return baslik;
  }

  function dizi(x) {
    var cikti = [];
    if (!x || typeof x === 'string' || typeof x.length !== 'number') return cikti;
    for (var i = 0; i < x.length; i++) {
      if (typeof x[i] === 'string' && x[i].trim() !== '') cikti.push(x[i].trim());
    }
    return cikti;
  }

  function dersMetni(liste) {
    var a = dizi(liste);
    if (a.length === 0) return '';
    if (a.length <= 2) return a.join(', ');
    return a[0] + ', ' + a[1] + ' +' + (a.length - 2);
  }

  function sure(dk) {
    dk = sayi(dk);
    if (dk === 0) return '0 dk';
    var sa = Math.floor(dk / 60);
    var dakika = dk % 60;
    if (sa === 0) return dakika + ' dk';
    if (dakika === 0) return sa + ' sa';
    return sa + ' sa ' + dakika + ' dk';
  }

  function normalize(v) {
    var haftaPlan = sayi(v.haftaPlanDk);
    var haftaCalis = sayi(v.haftaCalisDk);
    var uyum = null;
    if (typeof v.uyum === 'number' && isFinite(v.uyum)) {
      uyum = Math.round(v.uyum);
    } else if (haftaPlan > 0) {
      uyum = Math.round(haftaCalis / haftaPlan * 100);
    }
    return {
      program: !!v.program,
      planDk: sayi(v.planDk),
      calisDk: sayi(v.calisDk),
      ders: dersMetni(v.dersler),
      haftaPlanDk: haftaPlan,
      haftaCalisDk: haftaCalis,
      uyum: uyum,
      seri: tamSayi(v.seri) > 0 ? tamSayi(v.seri) : 0,
      geride: dizi(v.geride),
      enCok: (typeof v.enCok === 'string') ? v.enCok.trim() : '',
      gecenHaftaDk: sayi(v.gecenHaftaDk),
      gunAd: (typeof v.gunAd === 'string') ? v.gunAd : '',
      tohum: Math.abs(tamSayi(v.tohum))
    };
  }

  // Ogle sonrasi bildirimi
  function araMetin(d, t) {
    var baslik = sec(d.program ? ARA_BASLIK_PLAN : ARA_BASLIK_YOK, t, 12);
    var ders = d.ders ? ' (' + d.ders + ')' : '';
    var govde, s, k, asildi, fiil;

    if (d.program && d.planDk > 0) {
      if (d.calisDk === 0) {
        govde = sec([
          'Bugün planında ' + sure(d.planDk) + ' var' + ders + '. Akşama kadar güzel bir başlangıç yapalım.',
          'Bugün planında ' + sure(d.planDk) + ' var' + ders + '. İlk 25 dakikayla başlamak bile ritmi kurar.',
          'Bugünkü hedef ' + sure(d.planDk) + ders + '. Tek bir konuyla başlamak yeter.',
          'Günün planı hazır: ' + sure(d.planDk) + ders + '. Şimdi ilk adımı atmanın tam zamanı.'
        ], t, 13);
      } else if (d.calisDk < d.planDk) {
        s = sure(d.calisDk);
        k = sure(d.planDk - d.calisDk);
        govde = sec([
          s + ' çalıştın; hedefe ' + k + ' kaldı.',
          'Güzel gidiyorsun: ' + s + ' tamamlandı, planın için ' + k + ' daha var.',
          s + ' çalışma yaptın. Bugün için ' + k + ' kaldı; tek tek ilerlemek yeter.',
          'Bugünkü hedef ' + sure(d.planDk) + ', şu ana kadar ' + s + '. Kalan kısmı bir sonraki oturumda tamamlayabilirsin.'
        ], t, 13);
      } else {
        asildi = d.calisDk > d.planDk;
        fiil = asildi ? 'aştın' : 'tamamladın';
        govde = sec([
          'Bugünkü hedefi ' + fiil + ': ' + sure(d.calisDk) + ' çalıştın. Emeğin için tebrikler.',
          'Harika, ' + sure(d.calisDk) + ' çalışp planı ' + fiil + '. İstersen 10 dakikalık kısa bir tekrarla günü kapatabilirsin.',
          'Planın tamam: ' + sure(d.calisDk) + '. Gün sonunda notlarını bir kez gözden geçirmek iyi olur.',
          sure(d.calisDk) + ' ile bugünkü hedefi ' + (asildi ? 'geçtin' : 'tamamladın') + '. Dinlenmek de çalışmanın parçası; akşam kısa bir tekrar yeterli.'
        ], t, 14);
      }
    } else if (d.program) {
      govde = d.calisDk > 0 ? sec([
        'Bugün planlı bir çalışma yok; yine de ' + sure(d.calisDk) + ' emeğin var. İstersen kısa bir tekrarla günü kapatabilirsin.',
        'Bugünün planı boş ama ' + sure(d.calisDk) + ' çalıştın. Dinlenmeyi hak ettin; isteğe bağlı kısa bir tekrar yeter.',
        sure(d.calisDk) + ' çalışma kaydın var. Bugün planın dışında kaldı; ister dinlen, ister kısa bir tekrar yap.',
        'Bugün planlı çalışma yok, ama ' + sure(d.calisDk) + ' ile iyi bir ritim tuttun. Yarına hazırlanmak için isteğe bağlı bir tekrar yeter.'
      ], t, 15) : sec([
        'Bugün planlanmış bir çalışma yok. Dinlenmek de verimin parçası; istersen yarına kısa bir tekrarla hazırlanabilirsin.',
        'Bugün dinlenme günü gibi görünüyor. İstersen 15 dakikalık kısa bir tekrarla yarına hazırlanabilirsin.',
        'Planda bugün çalışma yok. Dinlenmek de çalışmanın bir parçası; yarın için istersen kısa bir tekrar yeterli.',
        'Bugün çalışma planı boş. Kısa bir dinlenmenin ardından, istersen yarınki konuya 10 dakika bakabilirsin.'
      ], t, 15);
    } else {
      govde = d.calisDk > 0 ? sec([
        'Bugün ' + sure(d.calisDk) + ' çalıştın, emeğin yerinde. Hazır programlardan birini seçersen ilerlemeni daha net takip edersin.',
        sure(d.calisDk) + ' çalışma tamam. Haftalık bir program eklersen bu ritim daha kolay korunur.',
        'Bugün ' + sure(d.calisDk) + ' emek var. Bir program oluşturmak bir dakika sürer ve ilerlemeni görmeni sağlar.',
        'Güzel bir başlangıç: ' + sure(d.calisDk) + ' çalıştın. Şimdi hazır bir programla bu ritmi sürdürmeyi deneyebilirsin.'
      ], t, 16) : sec([
        'Henüz bir çalışma programın yok. Hazır programlardan birini seçmek bir dakika sürer; gününü bugün planlamaya başlayabilirsin.',
        'Çalışma programın henüz hazır değil. Hazır bir programı seçip ilk adımı bugün atabilirsin.',
        'Bir programla çalışmak işini kolaylaştır. Hazır programlardan birini seçmek bir dakika sürer.',
        'Bugün için bir planın yok. Haftalık programını oluşturmak için en iyi zaman şimdi; hazır bir taslakla başlayabilirsin.'
      ], t, 16);
    }

    return { title: emojiEkle(baslik, t), body: govde };
  }

  // Gun sonu bildirimi
  function aksamMetin(d, t) {
    var baslik = sec(AKSAM_BASLIK, t, 5);
    var ozet, kalan, pct, analiz = [], govde, i, adayi;

    if (!d.program) {
      ozet = d.calisDk > 0 ? sec([
        'Bugün ' + sure(d.calisDk) + ' çalıştın. Güzel bir emeği; bir program eklersen ilerlemeni daha net takip edersin.',
        'Bugünün toplamı ' + sure(d.calisDk) + '. Hazır programlardan birini seçersen yarın için de yol haritan olur.',
        sure(d.calisDk) + ' çalışma kaydın var. Bir programla bu ritmi haftaya taşımak kolaylaşır.',
        'Bugün ' + sure(d.calisDk) + ' çalıştın, bu iyi bir başlangıç. Hazır bir program seçip yarını planlayabilirsin.'
      ], t, 9) : sec([
        'Bugün çalışma kaydı yok; yarın yeni bir gün. Hazır programlardan birini seçersen küçük adımlarla başlayabilirsin.',
        'Bugün kayıt görünmüyor, sorun değil. Yarın için hazır bir program seçmek bir dakika sürer.',
        'Bugün çalışma kaydı yok. Yarın için bir program oluşturursan gün gün ilerlemek kolaylaşır.',
        'Bugün sakin geçti. Yarın için hazır bir program seçip küçük bir adımla başlayabilirsin.'
      ], t, 9);
      return { title: emojiEkle(baslik, t), body: ozet };
    }

    if (d.planDk === 0) {
      ozet = d.calisDk > 0
        ? 'Bugün plansız ' + sure(d.calisDk) + ' çalıştın; bu da ilerlemeye katkı.'
        : 'Bugün planlı bir çalışma yoktu; dinlenmek de programın parçası.';
    } else if (d.calisDk === 0) {
      ozet = 'Bugün çalışma kaydı yok. Yarın yeni bir gün; ' +
        (d.ders
          ? 'bugünkü konular (' + d.ders + ') için kısa bir tekrar iyi olabilir.'
          : 'küçük bir adımla yeniden başlayabilirsin.');
    } else if (d.calisDk >= d.planDk) {
      ozet = d.calisDk > d.planDk
        ? 'Bugün planını aştın: ' + sure(d.calisDk) + ' çalıştın. Harika bir gün.'
        : 'Bugünkü hedefi tamamladın (' + sure(d.planDk) + '). Emeğin için tebrikler.';
    } else {
      kalan = d.planDk - d.calisDk;
      pct = Math.round(d.calisDk / d.planDk * 100);
      ozet = sec([
        'Bugün ' + sure(d.calisDk) + ' çalıştın; hedefe ' + sure(kalan) + ' kaldı.',
        'Bugünkü planın %' + pct + ' kadarı tamam: ' + sure(d.calisDk) + ' çalıştın.',
        'Bugün ' + sure(d.calisDk) + ' emeği koydun. Kalan ' + sure(kalan) + ' için yarın yer açabilirsin.',
        'Bugün ' + sure(d.calisDk) + ' çalıştın. Tamamlanmayan ' + sure(kalan) + ' için yarın küçük bir ek yapmak yeterli olabilir.'
      ], t, 10);
    }

    if (d.uyum !== null) {
      analiz.push(d.uyum >= 100
        ? 'Bu hafta planın üzerinde ilerliyorsun (%' + d.uyum + ').'
        : 'Bu hafta uyum %' + d.uyum + '.');
    }
    if (d.geride.length > 0) {
      adayi = sec([
        'Bu hafta ' + d.geride[0] + ' geride kaldı; yarın ona 30 dk ayırabilirsin.',
        d.geride[0] + ' biraz geride; yarın ona 30 dk ayırmak dengeyi kurar.'
      ], t, 11);
      analiz.push(adayi);
    }

    govde = ozet;
    for (i = 0; i < analiz.length; i++) {
      govde += ' ' + analiz[i];
    }
    if (d.seri >= 2) {
      adayi = govde + ' ' + d.seri + ' günlük seri devam ediyor.';
      if (adayi.length <= GOVDE_SINIR_AKSAM) govde = adayi;
    }

    return { title: emojiEkle(baslik, t), body: govde };
  }

  // Pazar haftalik rapor
  function haftaMetin(d, t) {
    var baslik = sec(HAFTA_BASLIK, t, 6);
    var toplam = d.haftaCalisDk;
    var cumleler = [], opsiyonel = [], sonEk, fark, govde, i, aday, G;

    if (toplam === 0) {
      cumleler.push('Bu hafta henüz çalışma kaydı yok; yeni hafta için küçük bir başlangıç yeter.');
    } else {
      cumleler.push(sec([
        'Bu hafta toplam ' + sure(toplam) + ' çalıştın.',
        'Haftanın toplamı ' + sure(toplam) + '.',
        'Bu hafta ' + sure(toplam) + ' çalışma biriktirdin.'
      ], t, 7));
      if (d.program && d.uyum !== null) {
        cumleler.push(d.uyum >= 100
          ? 'Planın üzerinde bir hafta geçirdin (%' + d.uyum + ').'
          : 'Plana uyum %' + d.uyum + '.');
      }
      if (d.gecenHaftaDk > 0) {
        fark = toplam - d.gecenHaftaDk;
        if (fark > 0) {
          cumleler.push('Geçen haftaya göre ' + sure(fark) + ' daha fazla çalıştın.');
        } else if (fark === 0) {
          cumleler.push('Geçen haftayla aynı seviyedesin.');
        } else {
          cumleler.push('Geçen haftaya göre ' + sure(-fark) + ' daha az çalışma var; yeni haftada bu farkı küçük adımlarla kapatabilirsin.');
        }
      }
      if (d.seri >= 2) {
        opsiyonel.push(d.seri + ' günlük çalışma serin var.');
      }
      if (d.enCok) {
        opsiyonel.push('En çok ' + d.enCok + ' üzerinde çalıştın.');
      }
    }

    if (d.geride.length > 0) {
      G = d.geride[0];
      sonEk = sec([
        'Gelecek hafta ' + G + ' için biraz daha yer açmak dengeyi kurar.',
        G + ' konusuna gelecek hafta birkaç ek oturum ayırmak iyi olur.',
        'Gelecek hafta ' + G + ' için yarım saat ek ayırmayı deneyebilirsin.'
      ], t, 8);
    } else if (d.program) {
      sonEk = sec([
        'Gelecek hafta programını bir kez gözden geçirmek iyi olur.',
        'Gelecek hafta için programını hafif bir ayarla yenileyebilirsin.'
      ], t, 8);
    } else {
      sonEk = 'Gelecek hafta için hazır bir program seçmek işini kolaylaştırır.';
    }

    govde = cumleler.join(' ');
    for (i = 0; i < opsiyonel.length; i++) {
      aday = govde + ' ' + opsiyonel[i] + ' ' + sonEk;
      if (aday.length <= GOVDE_SINIR_HAFTA) govde += ' ' + opsiyonel[i];
    }
    govde += ' ' + sonEk;

    return { title: emojiEkle(baslik, t), body: govde };
  }

  function uret(tur, v) {
    var d = normalize(v || {});
    var t = d.tohum;
    if (tur === 'hafta') return haftaMetin(d, t);
    if (tur === 'ara') return araMetin(d, t);
    return aksamMetin(d, t);
  }

  global.LEX_BLD_METIN = {
    uret: uret,
    sure: sure
  };
})(typeof window !== 'undefined' ? window : {});
