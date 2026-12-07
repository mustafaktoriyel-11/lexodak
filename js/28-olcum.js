// ---- Performans kaydı (yalnız gizli Deneme modu açıkken çalışır) ----
// Her sekme geçişinde (düğme ya da kaydırma) kare aralıkları, uzun görevler ve ana işlerin süreleri kaydedilir.
// Ayarlar › "Performans raporunu kopyala" ile metin olarak alınır. Deneme modu kapalıyken hiçbir şey çalışmaz.
(function(){
  function acik(){try{return localStorage.getItem('lex-deneme')==='1';}catch(e){return false;}}
  var F=[],L=[],O=[],K=[],calis=false,sonKay=0,simdiki=sekme();
  function sekme(){var c=document.body?document.body.className:'',m=/(?:^|\s)s-([a-z]+)/.exec(c);return m?m[1]:'calisma';}
  function dongu(t){if(!acik()){calis=false;return;}F.push(t);if(F.length>2400)F.splice(0,600);requestAnimationFrame(dongu);}
  function baslat(){if(calis||!acik())return;calis=true;requestAnimationFrame(dongu);}
  try{new PerformanceObserver(function(l){if(!acik())return;l.getEntries().forEach(function(e){L.push({t:e.startTime,d:e.duration});});if(L.length>400)L.splice(0,100);}).observe({type:'longtask'});}catch(e){}
  /* ana işleri sar: süreleri ölçülür, davranış değişmez */
  function sar(ad){var f=window[ad];if(typeof f!=='function'||f.__olc)return;
    var g=function(){if(!acik())return f.apply(this,arguments);var t0=performance.now();try{return f.apply(this,arguments);}finally{O.push({a:ad,t:t0,d:performance.now()-t0});if(O.length>800)O.splice(0,200);}};
    g.__olc=1;window[ad]=g;}
  window.LEX_OLC_IS=function(ad,t0){if(!acik())return;O.push({a:ad,t:t0,d:performance.now()-t0});if(O.length>800)O.splice(0,200);};
  ['LEX_KUT','MF_HAZIRLA','MF_SAYFA','LEX_KB_SIGDIR','LEX_RAF_DOLGU','LEX_SIGDIR'].forEach(sar);
  document.addEventListener('touchmove',function(){sonKay=performance.now();},{passive:true,capture:true});
  function ozet(g){
    var a=g.t-900,b=g.t+1500,fr=F.filter(function(x){return x>=a&&x<=b;}),gap=[],i;
    for(i=1;i<fr.length;i++)gap.push(fr[i]-fr[i-1]);
    var ilk=F.filter(function(x){return x>g.t;})[0];
    var lt=L.filter(function(x){return x.t+x.d>=a&&x.t<=b;}),ol={};
    O.filter(function(x){return x.t>=a&&x.t<=b;}).forEach(function(x){ol[x.a]=(ol[x.a]||0)+x.d;});
    g.ilk=ilk?Math.round(ilk-g.t):-1;g.enUzun=gap.length?Math.round(Math.max.apply(null,gap)):-1;
    g.k34=gap.filter(function(x){return x>34;}).length;g.k50=gap.filter(function(x){return x>50;}).length;g.kare=fr.length;
    g.lt=lt.length;g.ltT=Math.round(lt.reduce(function(s,x){return s+x.d;},0));g.ltM=Math.round(lt.reduce(function(m,x){return Math.max(m,x.d);},0));
    g.ol=Object.keys(ol).map(function(k){return k.replace(/^(LEX_|MF_)/,'')+' '+Math.round(ol[k]);}).join(', ');
  }
  function kaydet(on,son,tip){var t=performance.now();var g={t:t,on:on,son:son,tip:tip||((t-sonKay<700)?'kaydırma':'düğme')};
    if(!acik())return;K.push(g);if(K.length>48)K.shift();setTimeout(function(){ozet(g);},1600);}
  /* tapınak odaları sekme değildir; 24-tapinak.js oda değişiminde bunu çağırır (tür 'oda') */
  window.LEX_OLC_GECIS=function(on,son){kaydet(on,son,'oda');};
  /* sayaç düğmeleri: basılan düğme ve o anki yazısı kaydedilir (tür 'sayaç', ör. 'sayaç Başlat→Duraklat') */
  document.addEventListener('click',function(e){var t=e.target&&e.target.closest&&e.target.closest('#pm-basla,#pm-sifir');if(!t||!acik())return;
    var once=(t.textContent||'').trim();setTimeout(function(){var b=document.getElementById('pm-basla');kaydet(once,b?(b.textContent||'').trim():'?','sayaç');},0);},true);
  try{new MutationObserver(function(){
    var s=sekme();if(!s||s===simdiki)return;var on=simdiki;simdiki=s;kaydet(on,s);
  }).observe(document.body,{attributes:true,attributeFilter:['class']});}catch(e){}
  function rapor(){
    var o=['Lex Odak performans raporu','Sürüm: '+((document.getElementById('ayar-surum')||{}).textContent||'?'),
      'Cihaz: '+navigator.userAgent,'Ekran: '+screen.width+'x'+screen.height+' @'+(window.devicePixelRatio||1)+' · pencere '+innerWidth+'x'+innerHeight,
      'Kayıtlı kare: '+F.length+' · uzun görev desteği: '+(typeof PerformanceObserver!=='undefined'&&(PerformanceObserver.supportedEntryTypes||[]).indexOf('longtask')>=0?'var':'yok'),
      'Sütunlar: tür önce→sonra | ilk kare ms | en uzun kare ms | 34ms+ / 50ms+ kare | uzun görev sayı (toplam / en uzun ms) | ölçülen işler ms',''];
    K.filter(function(g){return g.ilk!==undefined;}).forEach(function(g,i){
      o.push((i+1)+'. '+g.tip+' '+g.on+'→'+g.son+' | '+g.ilk+' | '+g.enUzun+' | '+g.k34+' / '+g.k50+' | '+g.lt+' ('+g.ltT+' / '+g.ltM+')'+(g.ol?' | '+g.ol:''));});
    if(!K.length)o.push('Henüz geçiş kaydı yok.');
    return o.join('\n');
  }
  window.LEX_OLCUM={rapor:rapor,sayi:function(){return K.filter(function(g){return g.ilk!==undefined;}).length;},temizle:function(){K=[];F=[];L=[];O=[];}};
  window.addEventListener('lex-deneme-degisti',function(){if(acik()){K=[];baslat();}});
  baslat();
})();
