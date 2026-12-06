/* Özet motorunu ana iş parçacığının dışında çalıştırır: arayüz donmaz, ilerleme çubuğu akıcı ilerler. */
/* global LEXOZET */
importScripts('ozet.js');
self.onmessage = function (e) {
  var d = e.data || {};
  try {
    var sonuc = {};
    (d.oranlar || [0.2, 0.1, 0.3]).forEach(function (o, i) {
      sonuc[o] = LEXOZET.sablon(d.sayfalar, { oran: o, ad: d.ad, vurgu: d.vurgu || [], cizgi: d.cizgi || [], sayfaBoyutlari: d.boyut || null });
      self.postMessage({ tur: 'adim', i: i });
    });
    self.postMessage({ tur: 'bitti', sonuc: sonuc });
  } catch (err) {
    self.postMessage({ tur: 'hata', mesaj: String(err && err.message || err) });
  }
};
