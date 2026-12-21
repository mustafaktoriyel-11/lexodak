// ================= ÖLÇÜ (tanı): başlıktaki "Lex Odak" yazısına 1,5 sn basılı tut =================
(function(){
  var h=document.querySelector('h1');if(!h)return;var t=0;
  function goster(){
    var vv=window.visualViewport,m=document.querySelector('meta[name=viewport]');
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99999;background:#281619;color:#F2DDA8;padding:14px 18px;border-radius:14px;font:14px/1.5 monospace;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    d.textContent=(window.Capacitor?'UYGULAMA':'TARAYICI')+' · '+innerWidth+'×'+innerHeight+' · dpr '+(window.devicePixelRatio||1).toFixed(2)+' · ekran '+screen.width+'×'+screen.height+(vv?' · ölçek '+vv.scale.toFixed(2):'')+' · yazı '+getComputedStyle(document.documentElement).fontSize;
    document.body.appendChild(d);d.addEventListener('click',function(){d.remove();});setTimeout(function(){d.remove();},12000);
  }
  h.addEventListener('touchstart',function(){clearTimeout(t);t=setTimeout(goster,1500);},{passive:true});
  ['touchend','touchmove','touchcancel'].forEach(function(o){h.addEventListener(o,function(){clearTimeout(t);},{passive:true});});
})();
// ================= GERİ TUŞU =================
(function(){
  var G=[];   // {k:anahtar, fn:geri dönüş, iptal}
  try{history.scrollRestoration='manual';}catch(e){}
  function ust(){return G[G.length-1];}
  var bek=0,Q=[],bekT=0;   // bek: bekleyen history.back/go (popstate gelene dek yeni kayıt itilmez; yoksa yeni kayıt geri alınırken yanlışlıkla çağrılır)
  function it(k,fn){G.push({k:k,fn:fn});try{history.pushState({lex:G.length},'');}catch(e){}}
  function bos(){clearTimeout(bekT);bek=0;Q.splice(0).forEach(function(x){it(x.k,x.fn);});}
  function bekle(){bek=1;clearTimeout(bekT);bekT=setTimeout(bos,700);}   // popstate hiç gelmezse (güvenlik) kuyruk yine de boşalır
  function ekle(k,fn){if(bek)Q.push({k:k,fn:fn});else it(k,fn);}
  /* dus(k): en üstteki canlı kaydı düşürür. Üstte geri alınmayı bekleyen (iptal) kayıt varsa onu atlar; popstate sonunda iptal zinciri zaten history.go ile temizlenir */
  function dus(k){var i=G.length-1;while(i>=0&&G[i].iptal)i--;var u=G[i];
    if(u&&(!k||u.k===k)){u.iptal=true;if(i===G.length-1){bekle();history.back();}return true;}return false;}
  function hepsi(){if(!G.length)return;G.forEach(function(x){x.iptal=true;});bekle();history.go(-G.length);}
  addEventListener('popstate',function(e){
    var d=(e.state&&e.state.lex)||0,cal=[];
    while(G.length>d)cal.push(G.pop());
    cal.forEach(function(x){if(!x.iptal)try{x.fn();}catch(_){}});
    var k=0;for(var i=G.length-1;i>=0&&G[i].iptal;i--)k++;   // iptal edilmiş kayıtları atla
    if(k){bekle();history.go(-k);}else bos();
  });
  function sekme(){var c=document.body.classList;return c.contains('s-mevzuat')?'mevzuat':c.contains('s-mantik')?'mantik':c.contains('s-program')?'program':c.contains('s-istat')?'istat':c.contains('s-kutuphane')?'kutuphane':'sayac';}
  // sekme değişimi (alt menü ya da kaydırma): geri tuşu ana sekmeye (Sayaç) döner
  function sekmeGec(h){var c=sekme();if(!h||h===c)return;
    if(window.LEX_TAPINAK&&LEX_TAPINAK.acik())return;   // Tapınak açıkken alttaki sekme değişse de geri kayıtları (tpn, tpn-oda) bozulmaz
    if(h==='sayac'){hepsi();return;}
    var canli=G.filter(function(x){return !x.iptal;});
    if(canli.length===1&&canli[0]===ust()&&ust().k==='tab')return;
    G.forEach(function(x){x.iptal=true;});
    ekle('tab',function(){if(window.MF_SAYFA)window.MF_SAYFA('sayac');});
  }
  window.LEX_GERI={ekle:ekle,dus:dus,hepsi:hepsi,sekme:sekmeGec,ust:function(){var u=ust();return u&&!u.iptal?u.k:null;}};
  window.LEX_SEKME=sekme;
  // Android uygulaması (Capacitor): donanım/hareket geri tuşu web'deki geri mantığına bağlanır; gidecek yer yoksa uygulama kapanır
  try{
    var CAP=window.Capacitor,APP=CAP&&CAP.Plugins&&CAP.Plugins.App;
    if(APP&&APP.addListener)APP.addListener('backButton',function(){
      if(kalemAcik()){kalemUyar();return;}   /* kalem açıkken avuç geri tuşuna/hareketine değerse sayfa kapanmaz, uygulamadan çıkılmaz */
      if(G.some(function(x){return !x.iptal;}))history.back();
      else if(sekme()!=='sayac'&&window.MF_SAYFA)window.MF_SAYFA('sayac');
      else APP.exitApp();
    });
  }catch(e){}
  /* ---- Kalem açıkken avuç koruması (Android): sistem çubukları gizlenir (kenardan kaydırınca geçici görünür), geri tuşu yutulur ---- */
  function kalemAcik(){var g=document.getElementById('kt-gor');return !!(g&&!g.hidden&&g.classList.contains('ciz'));}
  var tostE=null,tostZ=0;
  function kalemUyar(){
    if(!tostE){tostE=document.createElement('div');tostE.className='lex-tost';tostE.setAttribute('role','status');tostE.setAttribute('aria-live','polite');document.body.appendChild(tostE);}
    tostE.textContent='Kalem açık. Çıkmak için önce kalemi kapat.';tostE.classList.remove('hata');void tostE.offsetWidth;tostE.classList.add('ac');
    clearTimeout(tostZ);tostZ=setTimeout(function(){tostE.classList.remove('ac');},2500);
  }
  (function(){
    var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
    var E=null;try{E=C.registerPlugin?C.registerPlugin('EkranDurum'):null;}catch(e){}if(!E&&C.Plugins)E=C.Plugins.EkranDurum;
    if(!E||!E.sistemCubuk)return;
    var son=false;
    function esle(){var k=kalemAcik()&&!document.hidden;if(k===son)return;son=k;try{E.sistemCubuk({gizli:k}).catch(function(){});}catch(e){}}
    function bagla(){var g=document.getElementById('kt-gor');if(!g)return false;
      try{new MutationObserver(esle).observe(g,{attributes:true,attributeFilter:['class','hidden']});}catch(e){}return true;}
    if(!bagla())document.addEventListener('DOMContentLoaded',bagla);
    document.addEventListener('visibilitychange',function(){if(!document.hidden){son=null;esle();}});
  })();
  var nav=document.getElementById('alt-nav');
  if(nav)nav.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-s]');if(b)sekmeGec(b.dataset.s);},true);
})();

// ================= ALT PENCERE ORTAKLARI: arka plan kilidi, aşağı kaydırarak kapatma, geri tuşu =================
(function(){
  var H=document.documentElement,n=0,oto=0;
  /* LEX_KILIT(true/false): sayaçlı arka plan kaydırma kilidi (html.lex-kilit → css: html+body overflow:hidden). Çağıran her true için bir kez false verir.
     Kilit ayrıca açık alt pencere/kart görününce kendiliğinden uygulanır (aşağıdaki gözlemci; sayaçtan bağımsız, sızamaz). */
  /* arka plan (karartılmış alan) üstünde sürüklemek sayfayı kaydırmasın; dinleyici yalnız kilitliyken bağlı kalır */
  function tmDur(e){if(n+oto&&e.cancelable&&e.target.nodeType===1&&e.target.matches(HEP))e.preventDefault();}
  var tmVar=false;function tmBagla(v){if(v===tmVar)return;tmVar=v;if(v)document.addEventListener('touchmove',tmDur,{passive:false});else document.removeEventListener('touchmove',tmDur,{passive:false});}
  function uygula(){var k=n>0||oto>0;H.classList.toggle('lex-kilit',k);tmBagla(k&&!window.LEX_TP_ACIK);}
  var KILIT=window.LEX_KILIT=function(a){n=Math.max(0,n+(a?1:-1));uygula();return n;};
  KILIT.say=function(){return n+oto;};
  var ACIK='.pm-sheet.acik,#alarm.acik,#sik-sor.acik,#sik-izn.acik,#alm-izn.acik,#pm-curu.acik,#koc-onay.acik,#pm-not.acik,#pm-dnm.acik,#sil-p.acik,.kt-ort:not([hidden]),.sb-pnl:not([hidden]),.uf-rk,.tp-ort:not([hidden])';
  var HEP='.pm-sheet,#alarm,#sik-sor,#sik-izn,#alm-izn,#pm-curu,#koc-onay,#pm-not,#pm-dnm,#sil-p,.kt-ort,.sb-pnl,.uf-rk,.tp-ort';
  function ilgili(e){return e.nodeType===1&&(e.matches(HEP)||!!e.querySelector(HEP));}
  function tara(){var o=document.querySelector(ACIK)?1:0;if(o!==oto){oto=o;uygula();}}
  if(window.MutationObserver)new MutationObserver(function(ms){
    if(window.LEX_TP_ACIK)return;   /* Tapınak açıkken kendi kilidi var; büyük DOM değişimlerinde tarama yapılmaz */
    for(var i=0;i<ms.length;i++){var m=ms[i];
      if(m.type==='attributes'){if(m.target.matches(HEP)){tara();return;}}
      else{var l=[].slice.call(m.addedNodes).concat([].slice.call(m.removedNodes));for(var j=0;j<l.length;j++)if(ilgili(l[j])){tara();return;}}}
  }).observe(document.body,{attributes:true,attributeFilter:['class','hidden'],childList:true,subtree:true});
  tara();
  /* Tapınak açıkken belge düzeyindeki pasif olmayan touchmove dinleyicisi kaldırılır (dokunuşlar ana iş parçacığını beklemesin) ve gözlemci susar; kapanınca geri gelir */
  window.LEX_TP_DURUM=function(acik){window.LEX_TP_ACIK=!!acik;if(acik)tmBagla(false);else{tara();uygula();}};

  /* LEX_ASAGI(sayfa,kapatFn,o): sayfa = karartma katmanı, panel = o.pan (varsayılan '.sheet-k'). Panel parmağı izler, bırakınca ya kapatFn çağrılır ya yerine döner.
     o.izin(): false dönerse (arka plana dokunarak kapanma kapalı pencereler) kaydırarak da kapanmaz. o.tut: kaydırma içerikte olsa da tutacak sayılan alan (varsayılan '.sheet-tut').
     Panelin içinde kaydırılmış bir alan varsa dokunma o alanın olur (kapanmaz). o.fare: fareyle sürüklemeye de izin ver. */
  window.LEX_ASAGI=function(sayfa,kapatFn,o){
    o=o||{};var pan=o.pan?sayfa.querySelector(o.pan):(sayfa.querySelector(':scope>.sheet-k')||sayfa.firstElementChild),fon=sayfa;if(!pan)return;
    var tutS=o.tut||'.sheet-tut',y0=null,x0=0,dy=0,t0=0,basladi=false,yut=false,h=0,bg=[39,19,22,.55];
    function renk(){var m=/rgba?\(([^)]+)\)/.exec(getComputedStyle(fon).backgroundColor);if(!m)return [39,19,22,.55];var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return [p[0],p[1],p[2],p.length>3?p[3]:1];}
    function kaydirilabilir(t){for(var e=t;e&&e.nodeType===1;e=e.parentNode){if(e.scrollTop>0)return true;if(e===pan)break;}return false;}
    function bas(e){
      if(e.touches&&e.touches.length>1){y0=null;return;}
      var t=e.target;if(!t.closest||t.closest('input,select,textarea,a,[contenteditable]'))return;
      if(o.izin&&!o.izin())return;
      if(!(tutS&&t.closest(tutS))&&kaydirilabilir(t))return;
      var p=e.touches?e.touches[0]:e;y0=p.clientY;x0=p.clientX;dy=0;t0=Date.now();basladi=false;}
    function hareket(e){
      if(y0===null)return;var p=e.touches?e.touches[0]:e,d=p.clientY-y0,dx=Math.abs(p.clientX-x0);
      if(!basladi){
        if(d>8&&d>dx){basladi=true;h=pan.offsetHeight||400;bg=renk();pan.style.transition='none';fon.style.transition='none';}
        else if(Math.abs(d)>8||dx>8){y0=null;return;}
        else return;}
      dy=Math.max(0,d);pan.style.transform='translateY('+dy+'px)';
      fon.style.backgroundColor='rgba('+bg[0]+','+bg[1]+','+bg[2]+','+(bg[3]*Math.max(0,1-dy/h)).toFixed(3)+')';
      if(e.cancelable)e.preventDefault();}
    function bitir(){
      if(y0===null)return;y0=null;if(!basladi)return;basladi=false;
      yut=true;setTimeout(function(){yut=false;},350);
      var hiz=dy/Math.max(1,Date.now()-t0);
      pan.style.transition='transform .2s ease-out';fon.style.transition='background-color .2s';
      if(dy>h*.25||(hiz>.5&&dy>30)){
        pan.style.transform='translateY('+(pan.offsetHeight+dy)+'px)';fon.style.backgroundColor='rgba('+bg[0]+','+bg[1]+','+bg[2]+',0)';
        setTimeout(function(){yut=false;try{kapatFn();}finally{pan.style.transition='';pan.style.transform='';fon.style.transition='';fon.style.backgroundColor='';}},200);
      }else{pan.style.transform='';fon.style.backgroundColor='';setTimeout(function(){pan.style.transition='';fon.style.transition='';},220);}}
    pan.addEventListener('touchstart',bas,{passive:true});pan.addEventListener('touchmove',hareket,{passive:false});
    pan.addEventListener('touchend',bitir);pan.addEventListener('touchcancel',bitir);
    if(o.fare){pan.addEventListener('mousedown',bas);addEventListener('mousemove',function(e){if(y0!==null&&e.buttons)hareket(e);});addEventListener('mouseup',bitir);}
    sayfa.addEventListener('click',function(e){if(yut){e.stopImmediatePropagation();e.preventDefault();}},true);
  };

  /* LEX_SHEET(p,o): alt pencereye aşağı kaydırma + (o.geri!==false ise) geri tuşu kaydı ekler. Pencerenin açılıp kapanması sınıftan (acik/gor, ya da o.acik(p)) izlenir:
     açılınca LEX_GERI'ye kayıt eklenir, kapanınca (düğme, arka plan, kaydırma, kaydedip kapatma...) kayıt düşer; geri tuşuyla gelindiyse o.kapat çağrılır.
     o.kapat: varsayılan arka plana tıklamak (pencerenin kendi kapatma mantığı); izin/pan/tut/fare: LEX_ASAGI'ye gider.
     Zaten kendi LEX_GERI kaydı olan pencerelerde geri:false ver. o.kaydir:false → kaydırarak kapatma eklenmez. */
  var SIRA=[];   // açık LEX_SHEET pencereleri (en üstteki sonda); Escape en üsttekini kapatır
  addEventListener('keydown',function(e){if(e.key!=='Escape'||e.defaultPrevented||!SIRA.length)return;var u=SIRA[SIRA.length-1];e.preventDefault();try{u();}catch(x){}});
  window.LEX_SHEET=function(p,o){
    if(!p)return;o=o||{};
    var kap=o.kapat||function(){p.click();},ac=o.acik||function(x){return x.classList.contains('acik');},k=o.k||p.id||'sheet';
    if(o.kaydir!==false&&(o.pan||p.querySelector('.sheet-k')))window.LEX_ASAGI(p,kap,o);
    if(!window.MutationObserver)return;
    var d=0,en=null,kp=false;   // d: 0 kapalı, 1 açık, 2 açık ve 'gor' görüldü; kp: kapanış animasyonu sürüyor (acik henüz kalkmadı)
    function bak(){
      var a=ac(p),g=p.classList.contains('gor');
      if(!a)kp=false;else if(kp){if(g)kp=false;else return;}
      if(!d&&a){d=1;SIRA.push(kap);
        if(o.geri!==false){en={c:true};var e=en;if(window.LEX_GERI)window.LEX_GERI.ekle(k,function(){e.c=false;try{kap();}catch(x){}});}}
      if(d===1&&g)d=2;
      if(d&&(!a||(d===2&&!g))){d=0;var i=SIRA.lastIndexOf(kap);if(i>=0)SIRA.splice(i,1);
        var e2=en;en=null;if(e2&&e2.c){e2.c=false;if(window.LEX_GERI)window.LEX_GERI.dus(k);}kp=a;}
    }
    new MutationObserver(bak).observe(p,{attributes:true,attributeFilter:['class','hidden']});
    bak();
  };
  /* geri tuşuyla kapanacak, ortada duran uyarı pencereleri (arka plana tıklamayla kapanmayanlar) için güvenli düğme */
  function dg(id){return function(){var b=document.getElementById(id);if(b)b.click();};}
  var P=function(id,o){window.LEX_SHEET(document.getElementById(id),o);};
  ['pm-ses-p'].forEach(function(id){P(id,{fare:true});});
  ['pr-p','ders-p','an-p','yazi-p','lex-sn-p'].forEach(function(id){P(id);});
  P('ayar-p',{geri:false});        // kendi LEX_GERI kaydı 10-bildirim.js'te
  P('sil-p',{kaydir:false});
  P('pm-curu',{kaydir:false,kapat:dg('pm-curu-tamam')});
  P('sik-izn',{kaydir:false,kapat:dg('sik-izn-sonra')});
  P('alm-izn',{kaydir:false,kapat:dg('alm-izn-sonra')});
  P('sik-sor',{kaydir:false,kapat:dg('sik-sor-kilit')});
  P('pm-dnm',{kaydir:false,kapat:dg('dnm-gec')});
})();
