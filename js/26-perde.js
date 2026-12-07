/* Hukukçunun Ufku · perde açılışı
   Uygulama açıldıktan sonra Ufuk sekmesine ilk girişte (sayfa yüklemesi başına bir kez) tiyatro perdesi kapalı durur;
   oyun arkada hazırlanır (sahne görselleri çözülür, yazı tipleri yüklenir), hazır olunca perde ortadan iki yana toplanarak açılır.
   Açılışa bir kumaş hışırtısı eşlik eder (Web Audio, işlenmiş gürültü; ses dosyası yok). */
(function(){
  'use strict';
  var MIN=500,MAX=2500,SURE=950;
  var goruldu=false,kok=null,t0=0,acildi=false,hazir=false,tm=0,C=null,gen=null;
  var AC=window.AudioContext||window.webkitAudioContext;
  function az(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
  function $(i){return document.getElementById(i);}

  /* ---------- ses: kullanıcı dokunuşunda bağlam kurulur, açılış anında hışırtı çalınır ---------- */
  function ctxKur(){
    if(!AC)return;
    try{if(!C)C=new AC();if(C.state==='suspended'&&C.resume)C.resume();}catch(e){C=null;}
    if(C)['pointerup','touchend','click','keydown'].forEach(function(t){document.removeEventListener(t,ctxKur,true);});
  }
  ['pointerup','touchend','click','keydown'].forEach(function(t){document.addEventListener(t,ctxKur,true);});
  function gurultu(){
    if(gen&&gen.sampleRate===C.sampleRate)return gen;
    var n=Math.floor(C.sampleRate*1.6),b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0),y=0;
    for(var i=0;i<n;i++){var w=Math.random()*2-1;y+=(w-y)*.55;d[i]=y*1.6;}   /* hafif yumuşatılmış beyaz gürültü */
    return gen=b;
  }
  function hisirti(){
    if(!C)return;
    try{
      if(C.state!=='running'&&C.resume)C.resume();
      var t=C.currentTime+.03,m=C.createGain(),buf=gurultu();
      m.gain.value=.2;m.connect(C.destination);
      /* f0 → f1 → f2: bant geçiren merkez frekansı süpürülür; zarf yavaş açılıp yavaş söner */
      var kt=function(bas,f0,f1,f2,q,tepe,at,sure){
        var s=C.createBufferSource(),bp=C.createBiquadFilter(),g=C.createGain();
        s.buffer=buf;bp.type='bandpass';bp.Q.value=q;
        bp.frequency.setValueAtTime(f0,bas);bp.frequency.exponentialRampToValueAtTime(f1,bas+sure*.45);bp.frequency.exponentialRampToValueAtTime(f2,bas+sure);
        g.gain.setValueAtTime(.0001,bas);g.gain.exponentialRampToValueAtTime(tepe,bas+at);g.gain.exponentialRampToValueAtTime(.0001,bas+sure);
        s.connect(bp);bp.connect(g);g.connect(m);s.start(bas,Math.random()*.2);s.stop(bas+sure+.05);};
      kt(t,520,1900,1000,.9,1,.3,1.0);          /* orta hışırtı */
      kt(t+.05,240,760,420,.7,.9,.4,1.1);       /* alçak, yumuşak kumaş gövdesi */
      kt(t+.1,3000,4300,2600,1.1,.16,.32,.85);  /* hafif tiz tül */
      setTimeout(function(){try{m.disconnect();}catch(e){}},2200);
    }catch(e){}
  }

  /* ---------- görünüm ---------- */
  var ROZET='<svg viewBox="60 100 400 270" aria-hidden="true"><defs><linearGradient id="pr-au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe49a"/><stop offset="1" stop-color="#c4902c"/></linearGradient></defs><g transform="translate(-19 0)" fill="none" stroke="url(#pr-au)" stroke-linecap="round"><path fill="url(#pr-au)" stroke="none" d="M92 180 H160 V187 Q146 189 146 202 V336 H212 Q216 316 222 298 H226 V360 H92 V354 Q106 352 106 340 V202 Q106 189 92 187 Z"/><path fill="url(#pr-au)" stroke="none" fill-rule="evenodd" d="M290 270 A90 90 0 1 0 470 270 A90 90 0 1 0 290 270 Z M329 270 A51 76 0 1 1 431 270 A51 76 0 1 1 329 270 Z"/><path d="M256 268 V130" stroke-width="10"/><path d="M132 128 H380" stroke-width="11"/><path d="M142 132 V151 M370 132 V151" stroke-width="5"/><path d="M127 152.5 H157 M355 152.5 H385" stroke-width="3.6"/><circle cx="256" cy="125" r="13" fill="url(#pr-au)" stroke="none"/><circle cx="256" cy="270" r="16" fill="url(#pr-au)" stroke="none"/></g></svg>';
  function yer(){
    if(!kok)return;
    var u=document.querySelector('.ust'),ic=document.querySelector('.ust-ic'),n=document.getElementById('alt-nav'),top=0,left=0,bot=0;
    if(u){var r=u.getBoundingClientRect(),pb=parseFloat(getComputedStyle(u).paddingBottom)||0;
      top=(pb>30&&ic)?ic.getBoundingClientRect().bottom+4:r.bottom-3;}
    if(n){var q=n.getBoundingClientRect();
      if(q.width<200&&q.left<=0&&q.height>innerHeight*.5)left=q.right;      /* yatay tablet: menü solda şerit */
      else bot=Math.max(0,innerHeight-q.top);}
    top=Math.max(0,Math.min(top,innerHeight*.5));
    kok.style.cssText='right:0;top:'+top.toFixed(1)+'px;left:'+left.toFixed(1)+'px;bottom:'+bot.toFixed(1)+'px';
  }
  var bekleyen=[];
  function kapat(hizli){
    clearTimeout(tm);
    if(!kok)return;
    var k=kok;kok=null;window.removeEventListener('resize',yer);
    bekleyen.splice(0).forEach(function(f){setTimeout(f,80);});   /* perde kalkınca bekleyen işler (ör. sınıf sorusu) */
    if(hizli){k.classList.add('hz');setTimeout(function(){if(k.parentNode)k.parentNode.removeChild(k);},260);}
    else if(k.parentNode)k.parentNode.removeChild(k);
  }
  function ac(){
    if(acildi||!kok)return;acildi=true;clearTimeout(tm);
    var k=kok;k.classList.add('ac');k.style.pointerEvents='none';
    hisirti();
    var bit=function(){if(kok===k)kapat();};
    k.addEventListener('animationend',function(e){if(e.target===k||(e.target.classList&&e.target.classList.contains('pr-sag')))bit();});
    setTimeout(bit,SURE+450);
  }

  /* ---------- hazırlık: oyun sahnesi arkada yüklenir ---------- */
  function gorsel(src){return new Promise(function(ok){
    var i=src;if(!i||!i.decode){ok();return;}
    i.decode().then(ok,ok);});}
  function sahneBekle(){
    var bas=performance.now();
    (function dene(){
      if(!kok)return;
      var s=document.querySelector('#mt-giris .uf-sahne');
      if(!s){if(performance.now()-bas<MAX){setTimeout(dene,40);}else hazir=true;return;}
      var im=[].slice.call(s.querySelectorAll('img')),p=im.map(gorsel);
      if(document.fonts&&document.fonts.ready)p.push(document.fonts.ready.catch?document.fonts.ready.catch(function(){}):document.fonts.ready);
      Promise.all(p).then(function(){hazir=true;},function(){hazir=true;});
    })();
  }
  /* iki ardışık sakin kare (>40ms olmayan) görülünce aç: oyunun yüklemesi açılış anındaki akıcılığı bozmasın */
  function sakin(cb){
    var a=0,say=0;
    function k(t){if(!kok||acildi)return;
      if(a){say=(t-a<40)?say+1:0;}a=t;
      if(say>=2)cb();else requestAnimationFrame(k);}
    requestAnimationFrame(k);
  }
  function donguBekle(){
    if(!kok||acildi)return;
    var gecen=performance.now()-t0;
    if(hazir&&gecen>=MIN){sakin(function(){ac();});return;}
    setTimeout(donguBekle,40);
  }
  function kur(){
    var d=document.createElement('div');d.className='pr-kok';d.setAttribute('aria-hidden','true');
    d.innerHTML='<div class="pr-k pr-sol"><div class="pr-ky"></div></div><div class="pr-k pr-sag"><div class="pr-ky"></div></div><div class="pr-vl"><div class="pr-vs"></div><div class="pr-ro">'+ROZET+'</div></div>';
    /* perde kapalıyken altındaki sahneye dokunma ve yatay sekme kaydırması geçmesin */
    ['touchstart','pointerdown','click'].forEach(function(t){d.addEventListener(t,function(e){e.stopPropagation();},{passive:true});});
    d.addEventListener('touchmove',function(e){e.stopPropagation();if(e.cancelable)e.preventDefault();},{passive:false});
    document.body.appendChild(d);kok=d;t0=performance.now();acildi=false;hazir=false;
    yer();window.addEventListener('resize',yer);
    try{sessionStorage.setItem('lex-perde','1');}catch(e){}
    sahneBekle();
    tm=setTimeout(function(){ac();},MAX);   /* en geç 2,5 sn */
    setTimeout(donguBekle,MIN);
  }
  function dene(){
    var b=document.body;
    if(!b||!b.classList.contains('s-mantik')){
      if(kok&&!acildi)kapat(true);        /* perde kapalıyken başka sekmeye geçildi (geri düğmesi, kaydırma, menü) */
      return;}
    if(goruldu)return;
    goruldu=true;
    if(/^#toren/.test(location.hash)||document.querySelector('.tp-kap'))return;   /* tören önizlemesi/tapınak: perde yok */
    kur();
  }
  function izle(){
    if(!window.MutationObserver){return;}
    new MutationObserver(function(){
      dene();
      if(kok&&!acildi&&document.querySelector('.tp-kap'))kapat(true);   /* tapınak açıldıysa perde yol vermeli */
    }).observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
    dene();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',izle);else izle();
  window.LEX_PERDE={bekliyor:function(){return !goruldu&&!/^#toren/.test(location.hash)&&!document.querySelector('.tp-kap');},acik:function(){return !!kok;},sonra:function(f){if(kok)bekleyen.push(f);else f();},_hisirti:hisirti};
})();
