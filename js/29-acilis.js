// ---- Yükleme ekranı hazırlığı: ilk kullanımda takılan işler ikon ekranının arkasında bir kez yapılır ----
// Ekran sabit olduğu için buradaki uzun işler takılma olarak görünmez. Her adım hata verse de sıradakine geçilir;
// hazırlık takılırsa ekranı index.html'deki 6 sn sınırı kapatır. (MF Odak js/33-acilis.js'in uyarlaması)
(function(){
  if(!document.getElementById('lex-acilis')||!window.LEX_ACILIS_KAPAT)return;
  function kare(){return new Promise(function(ok){requestAnimationFrame(function(){setTimeout(ok,0);});});}
  function bekle(ms){return new Promise(function(ok){setTimeout(ok,ms);});}
  function enCok(p,ms){return Promise.race([p,bekle(ms)]);}
  // Kütüphane'yi kaydırma önizlemesindeki gibi (.onizle) ekranın arkasında gerçek genişliğinde çizdir: kitap adları sığdırılsın, raf görselleri çözülsün
  async function kutuphane(){
    var pg=document.querySelector('.pg-kutuphane'),m=pg&&pg.parentElement;
    if(!pg||!window.LEX_KUT||document.body.classList.contains('s-kutuphane'))return;
    try{
      var cs=getComputedStyle(m),ic=m.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);
      pg.classList.add('onizle');var mw=parseFloat(getComputedStyle(pg).maxWidth);
      pg.style.width=(isNaN(mw)?ic:Math.min(ic,mw))+'px';pg.style.top='0';pg.style.left='0';
      await enCok(Promise.resolve(window.LEX_KUT()),2000);
      await kare();await bekle(90);await kare();   // raf boyut gözlemcisi (60 ms) de burada işini bitirsin
    }finally{pg.classList.remove('onizle');['width','top','left'].forEach(function(x){pg.style[x]='';});}
  }
  var ADIM=[
    function(){return document.fonts?enCok(document.fonts.ready,1200):0;},
    function(){if(window.LEX_MV_HAZIRLA)return enCok(window.LEX_MV_HAZIRLA(),2500);},   // mevzuat dizini (eski açılışta da yapılıyordu)
    function(){if(window.LEX_SES_ON)window.LEX_SES_ON();},
    kutuphane,
    function(){if(window.LEX_ODAK_ON)window.LEX_ODAK_ON();return bekle(60);}   // sayaç katlama ölçüleri; boyama otursun
  ];
  (async function(){
    await kare();await kare();   // önce ikon görünsün
    for(var i=0;i<ADIM.length;i++){
      var t=performance.now();
      try{await ADIM[i]();}catch(e){try{console.warn('açılış hazırlığı',i,e);}catch(x){}}
      if(window.LEX_OLC_IS)try{LEX_OLC_IS('açılış '+(i+1),t);}catch(e){}
      await kare();
    }
    window.LEX_ACILIS_KAPAT();
  })();
})();
