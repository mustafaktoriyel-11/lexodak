// ================= DERS DOSYALARI KÜTÜPHANESİ =================
(function(){
  var DB_AD='lex-kutuphane', MAX=100*1024*1024,BUYUK=50*1024*1024;
  var VARSAYILAN=['Borçlar Genel','Borçlar Özel','Ceza Genel','Ceza Özel','İcra ve İflas','İş Hukuku','Ticaret Hukuku','Eşya Hukuku','Medeni Hukuk','Anayasa Hukuku','MÖHUK'];
  var DIGER='Genel / Diğer';
  var AY=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  var ETIKET={vize:'Vize',final:'Final'};
  var $=function(i){return document.getElementById(i);};
  var kart=$('kt-kart');
  if(!kart)return;
  var durumEl=$('kt-durum'), listeEl=$('kt-liste'), icerik=$('kt-icerik');
  var st={meta:[],filtre:'',ara:'',db:null,hata:false,sekme:'dosya',acik:''};
  var durumT=0;

  // ---------- yardımcılar ----------
  var tostEl=null,tostT=0;
  // Odak Okuma paneli / tam ekran açıkken kt-durum alttaki sayfada kalır, görünmez: mesaj panelin üstünde kısa bir bildirim olarak da çıkar
  function tost(m,hata){
    if(!tostEl){tostEl=document.createElement('div');tostEl.className='lex-tost';tostEl.setAttribute('role','status');tostEl.setAttribute('aria-live','polite');document.body.appendChild(tostEl);}
    tostEl.textContent=m;tostEl.classList.toggle('hata',!!hata);
    void tostEl.offsetWidth;tostEl.classList.add('ac');
    clearTimeout(tostT);tostT=setTimeout(function(){tostEl.classList.remove('ac');},hata?5000:3500);
  }
  function bildir(m,kalici){
    var sp=document.getElementById('sb-pnl');if(m&&sp&&!sp.hidden)tost(m,kalici);
    durumEl.textContent=m||'';
    clearTimeout(durumT);
    if(m&&!kalici)durumT=setTimeout(function(){if(durumEl.textContent===m)durumEl.textContent='';},6000);
  }
  function tr(s){return String(s||'').toLocaleLowerCase('tr');}
  function boyutYaz(b){
    if(b<1024*1024)return Math.max(1,Math.round(b/1024))+' KB';
    return (b/1048576).toFixed(b<10485760?1:0).replace('.',',')+' MB';
  }
  function tarihYaz(ms){var d=new Date(ms);return d.getDate()+' '+AY[d.getMonth()]+' '+d.getFullYear();}
  function yeniId(){return 'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
  function dersler(){
    var l=[];
    try{l=JSON.parse(localStorage.getItem('lex-dersler')||'[]');}catch(e){}
    if(!Array.isArray(l)||!l.length)l=VARSAYILAN.slice();
    l=l.filter(function(x){return typeof x==='string'&&x&&x!==DIGER;});
    l.push(DIGER);
    return l;
  }
  function uzanti(m){
    if(m.tur==='pdf')return '.pdf';
    var t=(m.mime||'').toLowerCase();
    if(t.indexOf('png')>-1)return '.png';
    if(t.indexOf('webp')>-1)return '.webp';
    if(t.indexOf('gif')>-1)return '.gif';
    if(t.indexOf('heic')>-1)return '.heic';
    return '.jpg';
  }
  function guvenliAd(m){
    var a=String(m.ad||'dosya').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,'_').replace(/^\.+/,'').trim()||'dosya';
    return a.slice(0,120)+uzanti(m);
  }
  function uzantisiz(ad){return String(ad).replace(/\.(pdf|png|jpe?g|webp|gif|heic|heif|bmp|avif)$/i,'');}
  function yedekGerek(){
    if(!st.meta.length)return false;
    var n=parseInt(localStorage.getItem('lex-son-yedek'),10);
    return !n||(Date.now()-n)>30*86400000;
  }

  // ---------- IndexedDB ----------
  function idbAc(){
    if(st.db)return Promise.resolve(st.db);
    return new Promise(function(ok,hata){
      if(!window.indexedDB){hata(new Error('yok'));return;}
      var r;
      try{r=indexedDB.open(DB_AD,1);}catch(e){hata(e);return;}
      r.onupgradeneeded=function(){
        var d=r.result;
        if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'id'});
        if(!d.objectStoreNames.contains('veri'))d.createObjectStore('veri',{keyPath:'id'});
      };
      r.onsuccess=function(){
        st.db=r.result;
        st.db.onversionchange=function(){try{st.db.close();}catch(e){}st.db=null;};
        ok(st.db);
      };
      r.onerror=function(){hata(r.error||new Error('açılamadı'));};
      r.onblocked=function(){hata(new Error('engellendi'));};
    });
  }
  function islem(depolar,kip,fn){
    return idbAc().then(function(db){
      return new Promise(function(ok,hata){
        var t=db.transaction(depolar,kip), sonuc;
        t.oncomplete=function(){ok(sonuc);};
        t.onerror=function(){hata(t.error);};
        t.onabort=function(){hata(t.error||new Error('iptal'));};
        sonuc=fn(t);
      });
    });
  }
  function istek(r){return new Promise(function(ok,hata){r.onsuccess=function(){ok(r.result);};r.onerror=function(){hata(r.error);};});}
  function metaOku(){
    return idbAc().then(function(db){return istek(db.transaction('meta','readonly').objectStore('meta').getAll());});
  }
  function blobOku(id){
    return idbAc().then(function(db){return istek(db.transaction('veri','readonly').objectStore('veri').get(id));}).then(function(r){return r&&r.blob;});
  }
  /* bellekteki liste de güncellenir: sekmeye her girişte bütün kayıtları (kalem notları, atıf okuma sonuçları dahil, MB'larca) veritabanından
     baştan okumak Kütüphane'ye girişi belirgin geciktiriyordu; ekleme/silme/geri yükleme zaten yenile() çağırır */
  function metaYaz(m){
    if(st.yuklu&&m&&m.id){var i=0;for(;i<st.meta.length;i++)if(st.meta[i].id===m.id){st.meta[i]=m;break;}if(i===st.meta.length)st.yuklu=false;}
    return islem('meta','readwrite',function(t){t.objectStore('meta').put(m);});}
  function hataMesaji(e){
    var ad=e&&e.name;
    if(ad==='QuotaExceededError')return 'Telefonda yeterli alan yok. Bazı dosyaları silip tekrar dene.';
    return 'İşlem yapılamadı. Tekrar dene.';
  }

  // ---------- liste ----------
  function yenile(){
    return metaOku().then(function(l){
      st.meta=l||[];st.hata=false;st.yuklu=true;
    }).catch(function(){st.meta=[];st.hata=true;st.yuklu=false;}).then(ciz);
  }
  function sbVar(m){return !!(m&&m.sablon&&m.sablon.veri);}
  function sekGor(m){return st.sekme!=='sablon'||sbVar(m);}
  function dk(m){return m.ders||DIGER;}
  function dersAdi(d){return d===DIGER?'Diğer notlar':d;}
  var IK_PDF='<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h7.5L18 7.5v13H6.5z"/><path d="M14 3.5v4h4M9 12.5h6.5M9 15.5h6.5M9 18h4"/></svg>';
  var IK_RESIM='<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/></svg>';
  var HATA_H='<div class="kt-bos"><div class="kt-bs"><svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8 21 19.5H3z"/><path d="M12 9.8v4.6M12 17v.1"/></svg></div><p>Bu tarayıcı dosya saklamayı desteklemiyor.</p></div>';
  // ---------- kitap başlıkları: kelime bölünmez, uzun başlık küçülür ----------
  var SESLI='aeıioöuüAEIİOÖUÜâîû';
  function sesli(c){return SESLI.indexOf(c)>=0;}
  function hece(w){ // basit Türkçe hecelendirme: sesli sayısı kadar hece; ünsüz kümesi bir sonraki heceye (tek ünsüz) ya da bölünür (iki+)
    var p=[],i,n=w.length,b=0;
    for(i=0;i<n;i++){
      if(!sesli(w.charAt(i)))continue;
      var j=i+1,k=j;while(k<n&&!sesli(w.charAt(k)))k++;
      if(k>=n)break; // son ünsüzler bu heceye
      var u=k-j; // aradaki ünsüz sayısı
      var kes=u===0?j:(u===1?j:j+1); // ünsüz: V-CV, VC-CV
      if(kes-b>=2||u===0){p.push(w.slice(b,kes));b=kes;}
      i=kes-1;
    }
    p.push(w.slice(b));
    return p.length>1&&p[p.length-1].length<2?p.slice(0,-2).concat([p[p.length-2]+p[p.length-1]]):p;
  }
  var KB_OLCU={},KB_SIRA=[],KB_YUK=false,KB_FP='',KB_KIR=false,KB_ST=0,KB_LS='lex-kb-olcu',KB_MAX=300;
  /* Ölçüler yeniden açılışta da geçerli kalsın (ilk Kütüphane girişinde ~300 ms ölçüm yerine saklıdan okunur).
     Geçerlilik: başlık yazı biçimi + ekran yoğunluğu parmak izi (CSS değişirse değişir) ve biliniyorsa sürüm no (Ayarlar'daki yazı, sw.js'ten).
     Yalnız yazı tipleri yüklendikten sonra hesaplananlar saklanır (bitti kuralı); en eski girdiler atılır (300) */
  function kbSurum(){var e=document.getElementById('ayar-surum'),m=e&&/\d+/.exec(e.textContent||'');return m?m[0]:'';}
  function kbYukle(el){
    if(!el.closest('#kt-kitaplar'))return;KB_YUK=true;   /* parmak izi yalnız raf başlığından (her oturumda aynı öğe türü) */
    try{var cs=getComputedStyle(el);KB_FP=[cs.fontFamily,cs.fontSize,cs.fontWeight,cs.lineHeight,cs.letterSpacing,window.devicePixelRatio||1].join('/');
      var o=JSON.parse(localStorage.getItem(KB_LS)||'null'),sv=kbSurum();
      if(o&&o.fp===KB_FP&&o.d&&(!sv||!o.sv||o.sv===sv)){KB_OLCU=o.d;KB_SIRA=Object.keys(o.d);}
      else if(o)localStorage.removeItem(KB_LS);}catch(e){}
  }
  function kbSakla(){
    KB_ST=0;if(!KB_KIR||!KB_FP)return;KB_KIR=false;
    try{localStorage.setItem(KB_LS,JSON.stringify({fp:KB_FP,sv:kbSurum(),d:KB_OLCU}));}catch(e){}
  }
  var KB_SON='';
  /* zorla: boyut gözlemcisi (raf genişliği değişti) atlama kuralını aşar */
  function kbSigdir(zorla){
    var _t=performance.now(),l=document.querySelectorAll('#pg-kutuphane .kb-ad'),i,n=l.length,ek='|'+innerWidth+'|'+(document.documentElement.classList.contains('mf-gece')?1:0),sig=ek+'|'+n,hep=n>0,W=[],P=[],e,ad,hz;
    for(i=0;i<n&&hep;i++)if(!l[i]._kb)hep=false;
    if(hep&&!zorla&&KB_SON===sig){if(window.LEX_OLC_IS)LEX_OLC_IS('başlık sığdırma',_t);return;}   /* hepsi o pencerede/temada sığdırılmış: yerleşim okumadan çık */
    for(i=0;i<n&&!KB_YUK;i++)kbYukle(l[i]);
    /* önce hepsinin genişliği tek yerleşimle okunur; önbellekte olanlar sonra yalnız yazılır (öğe başına yaz-oku → N yerleşim idi) */
    for(i=0;i<n;i++)W[i]=l[i].clientWidth;
    for(i=0;i<n;i++){e=l[i];ad=e.getAttribute('data-ad');if(ad==null)ad=e.textContent;P[i]=W[i]&&KB_OLCU[ad+'|'+W[i]+ek]?W[i]:null;}
    for(i=0;i<n;i++)try{kbTek(l[i],ek,P[i]);}catch(x){}
    hep=n>0;for(i=0;i<n&&hep;i++)if(!l[i]._kb)hep=false;
    KB_SON=hep?sig:'';
    if(KB_KIR&&!KB_ST)KB_ST=setTimeout(function(){(window.requestIdleCallback||setTimeout)(kbSakla);},2000);   /* yazma boşta, girişi geciktirmesin */
    if(window.LEX_OLC_IS)LEX_OLC_IS('başlık sığdırma',_t);
  }
  function kbTek(el,ek,w0){
    var ad=el.getAttribute('data-ad');
    if(ad==null){ad=el.textContent;el.setAttribute('data-ad',ad);}
    var ws;
    function kur(sh){ws=ws||ad.split(/\s+/).filter(Boolean);el.innerHTML=ws.map(function(w){return '<span class="kw">'+esc(sh?hece(w).join('­'):w)+'</span>';}).join(' ');}
    /* sekme geçişinde her başlık baştan ölçülmesin (0,5 px adımlı döngü her adımda yerleşim hesaplatıyordu → Kütüphane'ye geçişte takılma):
       aynı ad + aynı genişlik + aynı pencere için sonuç saklanır; öğe zaten o sonuçla duruyorsa hiç dokunulmaz */
    var W0=w0!=null?w0:el.clientWidth;if(!W0)return; // gizli: sonra yeniden denenir
    var key=ad+'|'+W0+(ek!=null?ek:'|'+innerWidth+'|'+(document.documentElement.classList.contains('mf-gece')?1:0)),hz=KB_OLCU[key];
    if(hz){if(el._kb===key)return;
      el.style.cssText='';kur(hz.sh);el.style.overflowWrap='normal';el.style.wordBreak='normal';el.style.webkitHyphens='manual';el.style.hyphens='manual';el.style.fontSize=hz.fs+'px';el._kb=key;return;}
    el.style.cssText='';kur(false);
    var cs=getComputedStyle(el),ilk=parseFloat(cs.fontSize)||14,W=el.clientWidth;
    if(!W)return;
    var bitti=function(sh){if(!document.fonts||document.fonts.status==='loaded'){if(!KB_OLCU[key]){KB_SIRA.push(key);if(KB_SIRA.length>KB_MAX)delete KB_OLCU[KB_SIRA.shift()];}KB_OLCU[key]={fs:parseFloat(el.style.fontSize)||ilk,sh:sh};el._kb=key;KB_KIR=true;}};
    el.style.overflowWrap='normal';el.style.wordBreak='normal';el.style.webkitHyphens='manual';el.style.hyphens='manual';
    var sp=el.querySelectorAll('.kw'),fs=ilk,taban=Math.floor(ilk*.6);
    function sigdi(){
      var i,lh=parseFloat(getComputedStyle(el).lineHeight)||fs*1.17;
      for(i=0;i<sp.length;i++)if(sp[i].getBoundingClientRect().width>W+.5)return false;
      return Math.round(el.getBoundingClientRect().height/lh)<=3;
    }
    function genisSigdi(){for(var i=0;i<sp.length;i++)if(sp[i].getBoundingClientRect().width>W+.5)return false;return true;}
    while(true){
      el.style.fontSize=fs+'px';
      if(sigdi()){bitti(false);return;}
      if(fs<=taban)break;
      fs=Math.max(taban,fs-.5);
    }
    // yine sığmadıysa: en uzun kelimeler sığsın diye önce yalnız genişliğe bak (satır sayısı 3'ü aşabilir), sonra son çare hece bölme
    if(genisSigdi()){bitti(false);return;}
    kur(true);sp=el.querySelectorAll('.kw');
    el.style.fontSize=taban+'px';bitti(true);
  }
  window.LEX_KB_SIGDIR=kbSigdir;
  // ---------- kitap açma: kapak animasyonu + kısa ses ----------
  var KAC=null,KNOISE=null;
  function kitapSes(gec){
    try{
      var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!KAC)KAC=new C();
      var ac=KAC;if(ac.state==='suspended'&&ac.resume)ac.resume();
      var t=ac.currentTime+.02+(gec||0),m=ac.createGain();m.gain.value=.25;m.connect(ac.destination);
      if(!KNOISE){var n=Math.floor(ac.sampleRate*.6),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0),i;for(i=0;i<n;i++)d[i]=Math.random()*2-1;KNOISE=b;}
      function gur(g,a,tb,tz,pk){g.gain.setValueAtTime(.0001,tb);g.gain.exponentialRampToValueAtTime(pk,tb+a);g.gain.exponentialRampToValueAtTime(.0001,tz);}
      // 1) kapak gıcırtısı: bandgeçiren gürültü, süzgeç yukarı kayar
      var s1=ac.createBufferSource();s1.buffer=KNOISE;var f1=ac.createBiquadFilter(),g1=ac.createGain();
      f1.type='bandpass';f1.Q.value=6;f1.frequency.setValueAtTime(380,t);f1.frequency.exponentialRampToValueAtTime(900,t+.32);
      gur(g1,.08,t,t+.34,.22);s1.connect(f1);f1.connect(g1);g1.connect(m);s1.start(t);s1.stop(t+.36);
      // 2) yumuşak tok vuruş
      var o=ac.createOscillator(),g2=ac.createGain();o.type='sine';o.frequency.setValueAtTime(120,t+.02);o.frequency.exponentialRampToValueAtTime(55,t+.2);
      gur(g2,.01,t+.02,t+.24,.8);o.connect(g2);g2.connect(m);o.start(t+.02);o.stop(t+.26);
      // 3) sayfa hışırtısı: iki kısa tiz gürültü
      [.16,.3].forEach(function(dt,i){
        var s=ac.createBufferSource();s.buffer=KNOISE;var f=ac.createBiquadFilter(),g=ac.createGain();
        f.type='bandpass';f.Q.value=.9;f.frequency.value=i?4200:3200;
        gur(g,.05,t+dt,t+dt+(i?.24:.18),i?.16:.2);s.connect(f);f.connect(g);g.connect(m);s.start(t+dt,i*.1);s.stop(t+dt+.28);
      });
    }catch(e){}
  }
  // raftan kitap tutma sesi — parmakların cilde değdiği yumuşak tok ses + karton sürtünmesi + yandaki kitaba hafif tık
  function tutSes(){
    try{
      var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!KAC)KAC=new C();
      var ac=KAC;if(ac.state==='suspended'&&ac.resume)ac.resume();
      var t=ac.currentTime+.015,m=ac.createGain();m.gain.value=.28;m.connect(ac.destination);
      if(!KNOISE){var n=Math.floor(ac.sampleRate*.6),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0),i;for(i=0;i<n;i++)d[i]=Math.random()*2-1;KNOISE=b;}
      function gur(g,a,tb,tz,pk){g.gain.setValueAtTime(.0001,tb);g.gain.exponentialRampToValueAtTime(pk,tb+a);g.gain.exponentialRampToValueAtTime(.0001,tz);}
      // 1) parmak cilde değer: kısa, boğuk tok ses
      var o=ac.createOscillator(),g1=ac.createGain();o.type='sine';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(85,t+.09);
      gur(g1,.006,t,t+.11,.55);o.connect(g1);g1.connect(m);o.start(t);o.stop(t+.13);
      // 2) cilt rafta/komşu kitapta sürtünür: alçak geçiren gürültü, aşağı kayan süzgeç
      var s=ac.createBufferSource();s.buffer=KNOISE;var f=ac.createBiquadFilter(),g2=ac.createGain();
      f.type='lowpass';f.Q.value=1.2;f.frequency.setValueAtTime(1800,t+.03);f.frequency.exponentialRampToValueAtTime(700,t+.2);
      gur(g2,.03,t+.03,t+.22,.32);s.connect(f);f.connect(g2);g2.connect(m);s.start(t+.03,.2);s.stop(t+.24);
      // 3) yandaki kitaba hafif tık
      var s3=ac.createBufferSource();s3.buffer=KNOISE;var f3=ac.createBiquadFilter(),g3=ac.createGain();
      f3.type='bandpass';f3.Q.value=3;f3.frequency.value=2600;
      gur(g3,.003,t+.07,t+.11,.18);s3.connect(f3);f3.connect(g3);g3.connect(m);s3.start(t+.07,.4);s3.stop(t+.12);
    }catch(e){}
  }
  var KMESGUL=false;
  window.LEX_KITAP_AC=function(btn,git){
    if(KMESGUL||!btn)return;
    var az=false;try{az=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);}catch(e){}
    if(az){kitapSes();git();return;}
    /* önce kitap ekrana doğru yaklaşıp büyür, sonra kapak açılır; ses kapağın açılmaya başladığı ana ses saatiyle zamanlanır */
    var YAK=260,AC=480;
    KMESGUL=true;kitapSes(YAK/1000);btn.classList.add('yak');
    setTimeout(function(){btn.classList.add('ac');},YAK);
    setTimeout(function(){
      try{git();}finally{KMESGUL=false;btn.classList.remove('ac');btn.classList.remove('yak');}
    },YAK+AC);
  };
  // ---------- raf: ders kitapları ----------
  // kapak renkleri (koyu, ölçülü): [açık ton, koyu ton]
  var RENKLER=[['#7C2D3B','#4C1621'],['#2F4C73','#1A2C48'],['#5F6D3A','#38431F'],['#7B5333','#4A2E19'],['#5E3C62','#38213C'],['#2D6369','#173D43'],['#8A4B33','#592B1B'],['#31604C','#1B3A2D'],['#4D586B','#2C3342'],
    ['#9A3B2E','#5E1E16'],['#2A5D8F','#163657'],['#6E7A2A','#414916'],['#8C6A1F','#56400F'],['#7A3A6E','#481F41'],['#1F7368','#0F443D'],['#A04F5E','#632A35'],['#3C4E8C','#212C55'],['#5A7D3C','#33491F'],['#6B4430','#3E2618'],['#336E86','#1B4253'],['#8A5A2B','#553415'],['#5B3A7A','#331F48'],['#2E6B4F','#173F2D'],['#7D6A4A','#4A3D28']];
  /* kitap rengi: her ders ilk görüldüğünde en az kullanılan renge atanır ve saklanır (yan yana aynı renk olmasın, renk sonra değişmesin) */
  var RMAP=null;function renkOf(ad){ad=String(ad);
    if(!RMAP){try{RMAP=JSON.parse(localStorage.getItem('lex-kitap-renk2')||'{}')||{};}catch(e){RMAP={};}}
    if(RMAP[ad]==null||!RENKLER[RMAP[ad]]){var say=RENKLER.map(function(){return 0;}),k,h=5381,i,en=1e9,sec=0;for(k in RMAP)if(RENKLER[RMAP[k]])say[RMAP[k]]++;
      for(i=0;i<ad.length;i++)h=((h<<5)+h+ad.charCodeAt(i))|0;h=(h>>>0)%RENKLER.length;
      for(i=0;i<RENKLER.length;i++){var j=(h+i)%RENKLER.length;if(say[j]<en){en=say[j];sec=j;}}
      RMAP[ad]=sec;try{localStorage.setItem('lex-kitap-renk2',JSON.stringify(RMAP));}catch(e){}}
    return RENKLER[RMAP[ad]];}
  function secilenDersler(){
    var l=[];try{l=JSON.parse(localStorage.getItem('lex-dersler')||'[]');}catch(e){}
    return Array.isArray(l)?l.filter(function(x){return typeof x==='string'&&x&&x!==DIGER;}):[];
  }
  // ---------- kapak simgeleri (48x48, tek renk ince çizgi) ----------
  // Her ders için sade, ayırt edilir bir çizim; anahtar ders adıdır (aynı çizim birden çok ada bağlanabilir)
  var IK_TERAZI='<path d="M24 7v32M14 41h20M8 13h32M24 7v0"/><path d="M8 13 3 27h10zM40 13l-5 14h10z"/><path d="M3 27a5 4.5 0 0 0 10 0M35 27a5 4.5 0 0 0 10 0"/>';
  var IK_KILIC='<path d="M24 3l3.5 6V31h-7V9z"/><path d="M15 31h18M24 31v9M20 42h8"/>';
  var IK_KITAP='<path d="M24 12c-4-3-10-4-17-4v28c7 0 13 1 17 4 4-3 10-4 17-4V8c-7 0-13 1-17 4zM24 12v28"/><path d="M12 16h7M12 22h7M29 16h7M29 22h7"/>';
  var IK_GLOB='<circle cx="24" cy="24" r="17"/><ellipse cx="24" cy="24" rx="7" ry="17"/><path d="M7 24h34M10 14h28M10 34h28"/>';
  var IK_SKUL='<path d="M24 5l15 5v12c0 11-7 17-15 21C16 39 9 33 9 22V10z"/><path d="M17 24l5 5 9-10"/>';
  var IKON={
    'Anayasa Hukuku':'<path d="M6 17 24 7l18 10zM11 21v16M19 21v16M29 21v16M37 21v16M6 41h36M8 37h32"/>',
    'Medeni Hukuk':'<circle cx="17" cy="29" r="10"/><circle cx="31" cy="29" r="10"/><path d="M20 12l4-6 4 6-4 4z"/>',
    'Borçlar Genel':'<path d="M12 5h18l8 8v30H12z"/><path d="M30 5v8h8"/><text x="25" y="35" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor" stroke="none" font-family="Georgia,\'Times New Roman\',serif">§</text>',
    'Borçlar Hukuku':'<path d="M12 5h18l8 8v30H12z"/><path d="M30 5v8h8"/><text x="25" y="35" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor" stroke="none" font-family="Georgia,\'Times New Roman\',serif">§</text>',
    'Borçlar Özel':'<path d="M8 17h31M32 10l7 7-7 7M40 31H9M16 24l-7 7 7 7"/>',
    'Ceza Genel':IK_KILIC,
    'Ceza Hukuku':IK_KILIC,
    'Ceza Özel':'<path d="M14 24v-9a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v9"/><circle cx="14" cy="32" r="8"/><circle cx="34" cy="32" r="8"/><path d="M22 32h4"/>',
    'Ceza Muhakemesi':'<g transform="rotate(-45 22 17)"><rect x="12" y="12" width="20" height="10" rx="2.5"/><path d="M16.5 12v10M27.5 12v10"/></g><path d="M25.5 20.5 37 32"/><circle cx="38.2" cy="33.2" r="1.6"/><path d="M8 39c0-2 1.3-3 3-3h14c1.7 0 3 1 3 3v3H8z"/>',
    'İcra ve İflas':'<rect x="10" y="21" width="28" height="21" rx="3"/><path d="M16 21v-6a8 8 0 0 1 16 0v6"/><circle cx="24" cy="30" r="2.6"/><path d="M24 32.6V37"/>',
    'İş Hukuku':'<path d="M9 33a15 15 0 0 1 30 0zM4 33h40v6H4zM24 15v18M18 17l2 8M30 17l-2 8"/>',
    'Ticaret Hukuku':'<ellipse cx="24" cy="12" rx="13" ry="5"/><path d="M11 12v9c0 2.8 5.8 5 13 5s13-2.2 13-5v-9M11 21v9c0 2.8 5.8 5 13 5s13-2.2 13-5v-9M11 30v6c0 2.8 5.8 5 13 5s13-2.2 13-5v-6"/>',
    'Eşya Hukuku':'<path d="M5 23 24 7l19 16M10 19v22h28V19M20 41V30h8v11"/>',
    'Miras Hukuku':'<path d="M15 6h24v31a5 5 0 0 1-5 5H9a5 5 0 0 0 5-5zM15 6a5 5 0 0 0-5 5v26"/><path d="M21 15h12M21 21h12M21 27h8"/>',
    'MÖHUK':'<circle cx="24" cy="18" r="12"/><ellipse cx="24" cy="18" rx="5" ry="12"/><path d="M12 18h24M8 40h30M33 35l5 5-5 5"/>',
    'Milletlerarası Hukuk':IK_GLOB,
    'İdare Hukuku':'<path d="M7 42h34M9 42V25h30v17M5 25 24 16l19 9M18 42V32h5v10M29 32h4v5h-4M24 16V5M24 5h8v5h-8"/>',
    'İdari Yargı':IK_TERAZI,
    'Genel Kamu Hukuku':IK_SKUL.replace('M17 24l5 5 9-10','M24 14l3 6.5 7 .8-5.2 4.7 1.5 7L24 29.5 17.7 33l1.5-7L14 21.3l7-.8z'),
    'Medeni Usul':'<path d="M13 8h22v34H13zM19 5h10v7H19zM19 21h10M19 28h10M19 35h6"/>',
    'Roma Hukuku':'<path d="M5 14h38M8 14V9h32v5M8 40h32M10 40V26a4 4 0 0 1 8 0v14M20 40V26a4 4 0 0 1 8 0v14M30 40V26a4 4 0 0 1 8 0v14M5 40h38"/>',
    'Hukuk Tarihi':'<path d="M8 6h32M8 42h32M11 6v36M37 6v36M17 9c0 8 7 10 7 15s-7 7-7 15M31 9c0 8-7 10-7 15s7 7 7 15M20 15h8M24 26v8M19.5 38.5c1.5-3 7.5-3 9 0"/>',
    'Hukuk Başlangıcı':IK_KITAP,
    'Hukuk Felsefesi':'<g transform="translate(-2 0)"><path d="M14 34h18l-2 8H16zM18.5 34v-3h9v3"/><path d="M23 31C26 19 33 10 42 5c-1 9-7 17-16 21M23 31l14-21"/></g>',
    'İktisat':'<path d="M6 41h36M10 41V31M19 41V24M28 41V28M37 41V14M10 21l10-8 8 6 10-10M32 9h6v6"/>',
    'Kamu Maliyesi':'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="12.5" stroke-width="1.2"/><text x="24" y="31" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor" stroke="none" font-family="Georgia,\'Times New Roman\',serif">₺</text>',
    'Vergi Hukuku':'<circle cx="14" cy="14" r="6"/><circle cx="34" cy="34" r="6"/><path d="M38 9 10 39"/>',
    'Kıymetli Evrak':'<path d="M4 13h40v22H4z"/><circle cx="24" cy="24" r="5.5"/><path d="M9 18h4M35 30h4"/>',
    'Deniz Ticareti':'<circle cx="24" cy="9" r="4"/><path d="M24 13v29M16 20h16M7 30c1 8 8 12 17 12s16-4 17-12M7 30l-3 4M41 30l3 4"/>',
    'Sigorta Hukuku':'<path d="M5 26a19 18 0 0 1 38 0zM24 8V4M24 26v12a4 4 0 0 1-8 0"/>',
    'Avukatlık Hukuku':'<path d="M5 15h38v25H5zM17 15v-5h14v5M5 27h38M21 27v4h6v-4"/>',
    'Genel / Diğer':'<path d="M6 21V11a2 2 0 0 1 2-2h9l3 3h14a2 2 0 0 1 2 2v5M6 21h36v19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/>'
  };
  var IKON_GEN='<path d="M10 6h24a4 4 0 0 1 4 4v32H14a4 4 0 0 1-4-4zM10 38a4 4 0 0 1 4-4h24M17 14h14M17 20h10"/>';
  function ikonHtml(d){return '<svg class="kb-lo" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(IKON[d]||IKON_GEN)+'</svg>';}
  // büyük harf JS'te (CSS text-transform tr yerelini yok sayabiliyor)
  function kbBuyuk(t){t=String(t==null?'':t);try{return t.toLocaleUpperCase('tr');}catch(x){return t.replace(/i/g,'İ').replace(/ı/g,'I').toUpperCase();}}
  function renkVar(r){return '--c1:'+r[0]+';--c2:'+r[1];}
  function kitapHtml(d,n){
    var r=renkOf(d), ad=dersAdi(d);
    return '<div class="kt-hucre"><button type="button" class="kt-bk'+(n?'':' bos')+'" data-ders="'+esc(d)+'" style="'+renkVar(r)+'" aria-label="'+esc(ad)+', '+(n?n+' dosya':'dosya yok')+'"><span class="kb-sf" aria-hidden="true"><b>'+esc(ad)+'</b></span><span class="kb-kap"><i class="kb-cilt"></i><span class="kb-ic">'+ikonHtml(d)+'<b class="kb-ad" lang="tr">'+esc(kbBuyuk(ad))+'</b><small>'+kbBuyuk(n?n+' dosya':'boş')+'</small></span></span></button></div>';
  }
  // raftaki son satırı boş gözlerle tamamla (raf tahtası tam genişlikte görünsün)
  function dolgu(){
    var raf=$('kt-raf');if(!raf)return;
    [].forEach.call(raf.querySelectorAll('.kt-hucre.bosluk'),function(e){e.parentNode.removeChild(e);});
    var n=raf.querySelectorAll('.kt-hucre').length,k=$('kt-kitaplar');
    if(!n||!k)return;
    var c=getComputedStyle(raf).gridTemplateColumns.split(' ').length||1,e=(c-n%c)%c,i;
    for(i=0;i<e;i++){var d=document.createElement('div');d.className='kt-hucre bosluk';d.setAttribute('aria-hidden','true');k.appendChild(d);}
  }
  window.LEX_RAF_DOLGU=dolgu;
  // raftaki kitap sırası: [{d:ders, n:dosya sayısı}] — rafta ve sırt rafında aynı; ders seçilmediyse varsayılan dersler boş kitap olarak durur
  function rafSira(){
    var say={}, dolu=[], bos=[], gor={}, out=[], sec=secilenDersler();
    st.meta.forEach(function(m){var d=dk(m);say[d]=(say[d]||0)+1;});
    if(!sec.length)sec=VARSAYILAN.slice();
    sec.forEach(function(d){if(gor[d])return;gor[d]=1;(say[d]?dolu:bos).push(d);});
    Object.keys(say).forEach(function(d){if(!gor[d]&&d!==DIGER){gor[d]=1;dolu.push(d);}});
    dolu.forEach(function(d){out.push({d:d,n:say[d]});});
    if(say[DIGER])out.push({d:DIGER,n:say[DIGER]});
    bos.forEach(function(d){out.push({d:d,n:0});});
    return out;
  }
  function rafCiz(hata){
    var el=$('kt-kitaplar'), bn=$('kt-bosnot');
    if(hata){el.innerHTML=HATA_H;bn.hidden=true;return;}
    /* içerik değişmediyse raf yeniden kurulmaz: sekmeye her gelişte (özellikle kaydırarak geçişte önizleme + varış) baştan kurup
       bütün başlıkları yeniden ölçmek kaydırma animasyonunu takıltıyordu */
    var h=rafSira().map(function(k){return kitapHtml(k.d,k.n);}).join('');
    bn.hidden=!!st.meta.length;
    if(h===el._rafH&&el.firstChild){kbSigdir();return;}
    el.innerHTML=h;el._rafH=h;
    dolgu();kbSigdir();
  }
  // kitap içinde, dosyaların altında öteki kitaplar rafa dikine dizili sırtlar olarak durur; sırta dokununca o kitaba geçilir
  function sirtHtml(d,n){
    var r=renkOf(d), ad=dersAdi(d), h=0, i;for(i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))|0;
    var boy=88+((h>>>0)%4)*4, // sırt boyları hafif farklı (% olarak), gerçek raf gibi
        uw=ad.split(/\s+/).reduce(function(m,w){return Math.max(m,w.length);},0); // en uzun kelime: yazı boyu
    return '<button type="button" class="kt-sr'+(n?'':' bos')+'" data-ders="'+esc(d)+'" style="'+renkVar(r)+';--sb:'+boy+'%;--sf:'+(uw<=5?11:uw<=6?10:uw<=7?9:8)+'px" aria-label="'+esc(ad)+' kitabına geç, '+(n?n+' dosya':'dosya yok')+'">'+
      '<span class="sr-ic">'+ikonHtml(d)+'<b class="sr-ad" lang="tr">'+esc(kbBuyuk(ad))+'</b><small>'+(n||'')+'</small></span></button>';
  }
  function sirtCiz(acik){
    var el=$('kt-sirtlar'),rf=$('kt-sirt-raf');if(!el||!rf)return;
    var l=acik?rafSira().filter(function(k){return k.d!==acik;}):[];
    el.hidden=!l.length;
    rf.innerHTML=l.map(function(k){return sirtHtml(k.d,k.n);}).join('');
  }
  // ---------- ders görünümü (rafta bir kitap açıkken) ----------
  var rafY=0, pgEl=$('pg-kutuphane');
  function dersAc(d){
    if(st.acik)return;
    rafY=window.scrollY||0;
    st.acik=d;st.filtre=d;st.sekme='dosya';st.ara='';$('kt-ara').value='';
    var rn=renkOf(d),kk=$('kt-kart');kk.style.setProperty('--c1',rn[0]);kk.style.setProperty('--c2',rn[1]);
    pgEl.classList.add('kt-ders');
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-ders',function(){dersKapat(true);});
    ciz();window.scrollTo(0,0);
  }
  function dersKapat(geriden){
    if(!st.acik)return;
    st.acik='';st.filtre='';st.ara='';
    pgEl.classList.remove('kt-ders');
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-ders');
    ciz();window.scrollTo(0,rafY);
  }
  function satirHtml(m){
    var rz=m.etiket&&ETIKET[m.etiket]?' <span class="kt-rozet '+m.etiket+'">'+ETIKET[m.etiket]+'</span>':'';
    return '<div class="kt-satir"><button type="button" class="kt-ac" data-id="'+m.id+'"><span class="kt-sim">'+(m.tur==='pdf'?IK_PDF:IK_RESIM)+'</span><span class="kt-metin"><span class="kt-ad">'+esc(m.ad)+'</span><span class="kt-alt">'+(st.sekme==='sablon'?'Şablon · '+tarihYaz(m.sablon.tarih||m.eklendi):boyutYaz(m.boyut)+' · '+tarihYaz(m.eklendi))+rz+(st.sekme!=='sablon'&&sbVar(m)?' <span class="kt-rozet sb">Şablon</span>':'')+'</span></span></button><button type="button" class="kt-dd" data-id="'+m.id+'" aria-label="Seçenekler">⋯</button></div>';
  }
  function listeCiz(hata){
    var arac=$('kt-arac'), sek=$('kt-sek'), d=st.acik;
    $('kt-dbas').textContent=dersAdi(d);
    if(hata){arac.hidden=true;sek.hidden=true;$('kt-dsay').textContent='';listeEl.innerHTML=HATA_H;return;}
    var tum=st.meta.filter(function(m){return dk(m)===d;}), sbN=tum.filter(sbVar).length;
    $('kt-dsay').textContent=tum.length?tum.length+' dosya':'';
    if(!tum.length){
      arac.hidden=true;sek.hidden=true;
      listeEl.innerHTML='<div class="kt-bos"><div class="kt-bs"><svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5V7a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H17a1.5 1.5 0 0 1 1.5 1.5v1.3"/><path d="M3.5 17.5 6 11.2a1.5 1.5 0 0 1 1.4-1h12.4a1 1 0 0 1 .9 1.4l-2.4 6a1.5 1.5 0 0 1-1.4.9z"/></svg></div><p>Bu derse henüz dosya eklemedin. <b>+ Dosya ekle</b> ile PDF ya da tahta fotoğrafı koy.</p></div>';
      return;
    }
    sek.hidden=false;$('kt-sek-n').textContent=sbN?String(sbN):'';
    [].forEach.call(sek.querySelectorAll('button'),function(b){var on=b.getAttribute('data-t')===st.sekme;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');});
    if(st.sekme==='sablon'&&!sbN){
      arac.hidden=true;
      listeEl.innerHTML='<div class="kt-bos"><p>Bu derste henüz Odak Okuma yok. Bir PDF notunu açıp üstteki <b>Odak Okuma</b> düğmesine ya da notun yanındaki <b>⋯</b> menüsünden <b>Odak Okuma</b>’ya dokun; önemli cümleler, tanımlar ve ilgili maddeler burada toplanır.</p></div>';
      return;
    }
    arac.hidden=false;
    var q=tr(st.ara).trim();
    var l=tum.filter(function(m){return sekGor(m)&&(!q||tr(m.ad).indexOf(q)>=0);});
    l.sort(function(a,b){return b.eklendi-a.eklendi;});
    listeEl.innerHTML=l.length?l.map(satirHtml).join(''):'<p class="pm-kucuk kt-yok">Eşleşen dosya yok.</p>';
  }
  function ciz(){
    var _t=performance.now();try{cizIc();}finally{if(window.LEX_OLC_IS)LEX_OLC_IS('raf çizimi',_t);}
  }
  function cizIc(){
    var desteksiz=st.hata||!window.indexedDB;
    $('kt-ekle').hidden=$('kt-ekle2').hidden=desteksiz;
    $('kt-serit').hidden=desteksiz||!!st.acik||!yedekGerek();
    rafCiz(desteksiz);
    if(st.acik)listeCiz(desteksiz);else listeEl.innerHTML='';
    sirtCiz(desteksiz?'':st.acik);
    depoYaz();
  }
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function depoYaz(){
    var top=st.meta.reduce(function(a,m){return a+(m.boyut||0);},0);
    var el=$('kt-depo'), t='Kütüphane: '+boyutYaz(top);
    el.textContent=t;
    try{
      if(navigator.storage&&navigator.storage.estimate){
        navigator.storage.estimate().then(function(e){
          if(e&&e.quota!=null&&e.usage!=null){
            var bos=Math.max(0,e.quota-e.usage);
            el.textContent=t+' · Telefonda kullanılabilir alan: '+(bos>=1073741824?(bos/1073741824).toFixed(1).replace('.',',')+' GB':boyutYaz(bos));
          }
        }).catch(function(){});
      }
    }catch(e){}
  }

  // ---------- ekleme / düzenleme penceresi ----------
  var sh={kip:'',dosyalar:[],duz:null,ders:'',etiket:''};
  var shEl=$('kt-sheet');
  function dersSecenekleri(secili){
    var l=dersler();
    if(secili&&l.indexOf(secili)<0)l.splice(l.length-1,0,secili);
    $('kt-sh-ders').innerHTML=l.map(function(d){return '<option value="'+esc(d)+'"'+(d===secili?' selected':'')+'>'+esc(d)+'</option>';}).join('');
  }
  function etiketSec(e){
    sh.etiket=e;
    Array.prototype.forEach.call(document.querySelectorAll('#kt-sh-etiket .kt-eb'),function(b){
      var on=b.getAttribute('data-e')===e;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');
    });
  }
  function shAc(){
    shEl.hidden=false;
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-sheet',function(){shEl.hidden=true;});
  }
  function shKapat(geriden){
    if(shEl.hidden)return;
    shEl.hidden=true;
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-sheet');
  }
  function onerilenDers(){
    var d=st.acik||st.filtre||localStorage.getItem('lex-kut-son-ders')||'';
    return dersler().indexOf(d)>-1||d?d:dersler()[0];
  }
  function ekleSheet(dosyalar,reddedilen){
    sh.kip='ekle';sh.dosyalar=dosyalar;sh.duz=null;
    $('kt-sh-baslik').textContent=dosyalar.length>1?dosyalar.length+' dosya ekle':'Dosya ekle';
    var u=$('kt-sh-uyari');
    u.hidden=!reddedilen.length;u.textContent=reddedilen.join(' ');
    $('kt-sh-satirlar').innerHTML=dosyalar.map(function(f,i){
      return '<div class="kt-sh-satir"><span class="kt-sim">'+(f.tur==='pdf'?'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h7.5L18 7.5v13H6.5z"/><path d="M14 3.5v4h4M9 12.5h6.5M9 15.5h6.5M9 18h4"/></svg>':'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/></svg>')+'</span><input type="text" class="lex-in kt-ad-in" data-i="'+i+'" value="'+esc(f.ad)+'" maxlength="150" aria-label="Dosya adı"><span class="kt-boy">'+boyutYaz(f.file.size)+'</span></div>';
    }).join('');
    dersSecenekleri(onerilenDers());
    etiketSec('');
    $('kt-sh-kaydet').textContent='Kaydet';
    shAc();
  }
  function duzenleSheet(m){
    sh.kip='duzenle';sh.duz=m;sh.dosyalar=[];
    $('kt-sh-baslik').textContent='Dersi ve etiketi değiştir';
    $('kt-sh-uyari').hidden=true;
    $('kt-sh-satirlar').innerHTML='<div class="kt-sh-satir"><span class="kt-sim">'+(m.tur==='pdf'?'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h7.5L18 7.5v13H6.5z"/><path d="M14 3.5v4h4M9 12.5h6.5M9 15.5h6.5M9 18h4"/></svg>':'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/></svg>')+'</span><input type="text" class="lex-in kt-ad-in" data-i="0" value="'+esc(m.ad)+'" maxlength="150" aria-label="Dosya adı"></div>';
    dersSecenekleri(m.ders);
    etiketSec(m.etiket||'');
    $('kt-sh-kaydet').textContent='Kaydet';
    shAc();
  }
  var kaydediyor=false;
  async function shKaydet(){
    if(kaydediyor)return;
    kaydediyor=true;$('kt-sh-kaydet').disabled=true;
    var ders=$('kt-sh-ders').value||DIGER, girdiler=document.querySelectorAll('#kt-sh-satirlar .kt-ad-in');
    try{
      if(sh.kip==='duzenle'){
        var m=sh.duz, ad=(girdiler[0].value||'').trim();
        m.ad=uzantisiz(ad)||m.ad;m.ders=ders;m.etiket=sh.etiket;
        await metaYaz(m);
        shKapat();bildir('Kaydedildi.');
      }else{
        var ilk=!st.meta.length, eklenen=0, hatali=0, son=null;
        for(var i=0;i<sh.dosyalar.length;i++){
          var f=sh.dosyalar[i], ad2=uzantisiz((girdiler[i].value||'').trim())||f.ad;
          var id=yeniId();
          var blob=f.file.slice(0,f.file.size,f.mime);
          var meta={id:id,ad:ad2,ders:ders,tur:f.tur,mime:f.mime,boyut:f.file.size,eklendi:Date.now(),etiket:sh.etiket,sonSayfa:1};
          try{
            await islem(['meta','veri'],'readwrite',function(t){t.objectStore('veri').put({id:id,blob:blob});t.objectStore('meta').put(meta);});
            eklenen++;
          }catch(e){hatali++;son=e;}
        }
        if(eklenen){
          try{localStorage.setItem('lex-kut-son-ders',ders);}catch(e){}
          if(ilk&&navigator.storage&&navigator.storage.persist){try{navigator.storage.persist();}catch(e){}}
        }
        shKapat();
        if(hatali)bildir(eklenen?eklenen+' dosya eklendi, '+hatali+' dosya eklenemedi. '+hataMesaji(son):hataMesaji(son),true);
        else bildir(eklenen+' dosya eklendi.');
        // PDF görüntüleyiciyi internet varken önceden indir (sonra internetsiz açılsın)
        if(eklenen&&navigator.onLine!==false)['pdfjs.min.mjs','pdfjs.worker.min.mjs','jbig2.wasm','openjpeg.wasm'].forEach(function(u){try{fetch(u).catch(function(){});}catch(e){}});
      }
      await yenile();
    }catch(e){
      bildir(hataMesaji(e),true);
    }finally{kaydediyor=false;$('kt-sh-kaydet').disabled=false;}
  }
  shEl.addEventListener('click',function(e){
    if(e.target.getAttribute&&e.target.getAttribute('data-kapat'))shKapat();
    var b=e.target.closest('.kt-eb');if(b)etiketSec(b.getAttribute('data-e'));
  });
  $('kt-sh-iptal').addEventListener('click',function(){shKapat();});
  $('kt-sh-kaydet').addEventListener('click',shKaydet);

  // ---------- dosya seçimi ----------
  var inp=$('kt-dosya');
  function dosyaSec(){inp.value='';inp.click();}
  $('kt-ekle').addEventListener('click',dosyaSec);
  $('kt-ekle2').addEventListener('click',dosyaSec);
  $('kt-dkapat').addEventListener('click',function(){dersKapat(false);});
  // sırttan başka kitaba geç: kitap tutulma sesiyle hafifçe aşağı kımıldar, sayfa o kitapla yenilenir (geri tuşu yine rafa döner)
  $('kt-sirt-raf').addEventListener('click',function(e){
    var b=e.target.closest('.kt-sr');if(!b||KMESGUL||!st.acik)return;
    var d=b.getAttribute('data-ders'),az=false;try{az=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);}catch(x){}
    function gec(){
      st.acik=d;st.filtre=d;st.sekme='dosya';st.ara='';$('kt-ara').value='';
      var rn=renkOf(d),kk=$('kt-kart');kk.style.setProperty('--c1',rn[0]);kk.style.setProperty('--c2',rn[1]);
      ciz();try{window.scrollTo({top:0,behavior:az?'auto':'smooth'});}catch(x){window.scrollTo(0,0);}
    }
    tutSes();if(az){gec();return;}
    // sırt tutulunca hafifçe aşağı kımıldar, sonra kitabın dosyaları gelir
    KMESGUL=true;b.classList.add('cek');
    setTimeout(function(){try{gec();}finally{KMESGUL=false;}},260);
  });
  $('kt-kitaplar').addEventListener('click',function(e){
    var b=e.target.closest('.kt-bk');if(!b)return;
    var d=b.getAttribute('data-ders');
    window.LEX_KITAP_AC(b,function(){dersAc(d);});
  });
  inp.addEventListener('change',function(){
    var fl=Array.prototype.slice.call(inp.files||[]), gecerli=[], red=[];
    fl.forEach(function(f){
      var t=(f.type||'').toLowerCase(), pdf=t==='application/pdf'||(!t&&/\.pdf$/i.test(f.name));
      var res=t.indexOf('image/')===0;
      if(!pdf&&!res){red.push('"'+f.name+'" PDF ya da resim olmadığı için eklenmedi.');return;}
      if(f.size>MAX){red.push('"'+f.name+'" '+boyutYaz(f.size)+' olduğu için eklenmedi (en çok 100 MB).');return;}
      if(f.size>BUYUK)red.push('"'+f.name+'" '+boyutYaz(f.size)+': büyük dosya, eski telefonlarda yavaş açılabilir.');
      gecerli.push({file:f,tur:pdf?'pdf':'resim',mime:pdf?'application/pdf':t,ad:uzantisiz(f.name)||'Dosya'});
    });
    inp.value='';
    if(!gecerli.length){if(red.length)bildir(red.join(' '),true);return;}
    bildir('');
    ekleSheet(gecerli,red);
  });

  // ---------- liste olayları ----------
  var araT=0;
  $('kt-ara').addEventListener('input',function(e){
    clearTimeout(araT);var v=e.target.value;
    araT=setTimeout(function(){st.ara=v;ciz();},120);
  });
  $('kt-cipler').addEventListener('click',function(e){
    var b=e.target.closest('.kt-cip');if(!b)return;
    st.filtre=b.getAttribute('data-d')||'';ciz();
  });
  $('kt-serit').addEventListener('click',function(){
    var y=$('yd-kart');
    if(y){y.open=true;if(y.scrollIntoView)y.scrollIntoView({behavior:'smooth',block:'start'});}
  });
  listeEl.addEventListener('click',function(e){
    var d=e.target.closest('.kt-dd');
    if(d){menuAc(d.getAttribute('data-id'));return;}
    var a=e.target.closest('.kt-ac');
    if(a){if(st.sekme==='sablon'){var mm=bul(a.getAttribute('data-id'));if(mm)sbAc(mm);}else gorAc(a.getAttribute('data-id'));}
  });
  $('kt-sek').addEventListener('click',function(e){
    var b=e.target.closest('button[data-t]');if(!b)return;
    st.sekme=b.getAttribute('data-t');st.filtre='';ciz();
  });
  function bul(id){for(var i=0;i<st.meta.length;i++)if(st.meta[i].id===id)return st.meta[i];return null;}

  // ---------- satır menüsü ----------
  var mnEl=$('kt-menu'), mnId=null;
  function menuAc(id){
    var m=bul(id);if(!m)return;
    mnId=id;$('kt-mn-ad').textContent=m.ad;mnEl.hidden=false;$('kt-mn-notlu').hidden=!(notSay(m)>0);
    $('kt-mn-sablon').hidden=m.tur!=='pdf';$('kt-mn-sablon').innerHTML=(sbVar(m)?'Odak Okuma’yı yenile':'Odak Okuma')+' <i class="sb-beta">Beta</i>';$('kt-mn-sablonac').hidden=!sbVar(m);
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-menu',function(){mnEl.hidden=true;});
  }
  function menuKapat(){
    if(mnEl.hidden)return;
    mnEl.hidden=true;
    if(window.LEX_GERI)window.LEX_GERI.dus('kt-menu');
  }
  mnEl.addEventListener('click',function(e){
    if(e.target.getAttribute&&e.target.getAttribute('data-kapat')){menuKapat();return;}
    var b=e.target.closest('.kt-mn-b');if(!b)return;
    var m=bul(mnId), i=b.getAttribute('data-i');
    menuKapat();
    if(!m)return;
    // geri tuşu kaydı kapanırken popstate asenkron; işlemi bir sonraki turda yap
    setTimeout(function(){
      if(i==='ad')adDegistir(m);
      else if(i==='ders')duzenleSheet(m);
      else if(i==='indir')dsAc(m,null,'indir',true);
      else if(i==='paylas')paylas(m);
      else if(i==='notlu')dsAc(m,null);
      else if(i==='sablon')sbCikar(m);
      else if(i==='sablonac')sbAc(m);
      else if(i==='sil')sil(m);
    },window.LEX_GERI?60:0);
  });
  async function adDegistir(m){
    var y=prompt('Yeni ad',m.ad);
    if(y===null)return;
    y=uzantisiz(y.trim());
    if(!y)return;
    try{m.ad=y;await metaYaz(m);bildir('Yeniden adlandırıldı.');await yenile();}
    catch(e){bildir(hataMesaji(e),true);}
  }
  async function sil(m){
    if(!confirm('"'+m.ad+'" silinsin mi? Bu işlem geri alınamaz.'))return;
    try{
      await islem(['meta','veri'],'readwrite',function(t){t.objectStore('meta').delete(m.id);t.objectStore('veri').delete(m.id);t.objectStore('veri').delete(m.id+'#odak');});
      bildir('Silindi.');await yenile();
    }catch(e){bildir(hataMesaji(e),true);}
  }
  // dosyayı kaydet: Android'de İndirilenler/Lex Odak (Android 7-9: Belgeler/Lex Odak), web'de doğrudan indirme. Söz: 'tamam' | 'iptal' | 'hata'
  function nedenKisa(e){var t=String(e&&(e.message||e.errorMessage||e)||'bilinmeyen hata').replace(/\s+/g,' ').replace(/^(Error|Exception):\s*/i,'').trim();return t.slice(0,70);}
  async function dosyaKaydet(blob,ad,mime){
    if(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()&&window.LEX_DOSYA_KAYDET){
      try{var k=await window.LEX_DOSYA_KAYDET(blob,ad);bildir('İndirildi · '+k.yol);return 'tamam';}
      catch(e){
        bildir('Kaydedilemedi ('+nedenKisa(e)+'). Paylaş ile gönderebilirsin.',true);
        var so2=await window.LEX_DOSYA(blob,ad,mime,null,{baslik:ad});
        if(so2==='paylasildi')return 'tamam';
        if(so2==='iptal')return 'iptal';
        return 'hata';
      }
    }
    var so=await window.LEX_DOSYA(blob,ad,mime,null,{baslik:ad,indir:true});
    if(so==='indirildi'||so==='paylasildi'){bildir('İndirildi · '+ad);return 'tamam';}
    if(so==='iptal')return 'iptal';
    bildir('Kaydedilemedi.',true);return 'hata';
  }
  async function paylas(m,blobHazir){
    try{
      var b=blobHazir||await blobOku(m.id);
      if(!b){bildir('Dosya bulunamadı.',true);return;}
      var so=await window.LEX_DOSYA(b,guvenliAd(m),m.mime||b.type,null,{baslik:m.ad});
      if(so==='hata')bildir('Paylaşılamadı.',true);
    }catch(e){bildir('Paylaşılamadı.',true);}
  }

  // ---------- görüntüleyici ----------
  var gor=$('kt-gor'), kaydir=$('kt-gor-kaydir'), ic=$('kt-gor-ic'), msg=$('kt-gor-msg'), sayfaEl=$('kt-gor-sayfa');
  var G=null; // açık görüntüleyici durumu
  // ---------- tam ekran (S Pen ile yazarken alt çubuğa/dock'a değip uygulamadan çıkılmasın) ----------
  var FS_E=document.documentElement,tamBtn=$('kt-tam-ac');
  function tamEkranMi(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
  function tamEkranVar(){return !!(FS_E.requestFullscreen||FS_E.webkitRequestFullscreen);}
  function tamEkranIste(){
    try{
      var p=FS_E.requestFullscreen?FS_E.requestFullscreen({navigationUI:'hide'}):FS_E.webkitRequestFullscreen&&FS_E.webkitRequestFullscreen();
      if(p&&p.catch)p.catch(function(){});
    }catch(e){}
  }
  function tamEkranBirak(){
    tamBtn.hidden=true;
    try{
      if(!tamEkranMi())return;
      var p=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen&&document.webkitExitFullscreen();
      if(p&&p.catch)p.catch(function(){});
    }catch(e){}
  }
  function tamDugme(){tamBtn.hidden=!(G&&tamEkranVar()&&!tamEkranMi());}
  tamBtn.addEventListener('click',function(){tamEkranIste();});
  // ---------- yerleşim değişince (tam ekran, döndürme, çizim sütunu) sayfaları yeniden sığdır ----------
  var duzT=0,duzLw=0;
  function duzenIste(){clearTimeout(duzT);duzT=setTimeout(duzenUygula,140);}
  function duzenUygula(){
    var g=G;tamDugme();
    if(!g)return;
    var w=kaydir.clientWidth;if(!w||Math.abs(w-duzLw)<2)return;
    if(PN||(CZ.ciziyor)){duzenIste();return;}
    duzLw=w;secTemizle();
    if(g.m.tur==='pdf'){
      if(!g.sayfalar.length||!g.obs)return;
      var oran=kaydir.scrollHeight>0?kaydir.scrollTop/kaydir.scrollHeight:0;
      yerlestir(g,g.sayfa);kaydir.scrollTop=oran*kaydir.scrollHeight;
    }else resimOlcek(g);
  }
  document.addEventListener('fullscreenchange',duzenIste);
  document.addEventListener('webkitfullscreenchange',duzenIste);
  window.addEventListener('resize',duzenIste);
  try{new ResizeObserver(duzenIste).observe(kaydir);}catch(e){}
  var pdfjsP=null;
  function pdfjsYukle(){
    if(!pdfjsP){
      pdfjsP=import(new URL('pdfjs.min.mjs',document.baseURI).href).then(function(m){
        m.GlobalWorkerOptions.workerSrc='./pdfjs.worker.min.mjs';
        return m;
      }).catch(function(e){pdfjsP=null;throw e;});
    }
    return pdfjsP;
  }
  var kilitA=false;
  function kilitle(k){if(k===kilitA)return;kilitA=k;if(window.LEX_KILIT)window.LEX_KILIT(k);}   // ortak sayaçlı kilit (05-olcu.js); çift çağrı sayacı bozmaz
  function mesaj(t,dugme){
    msg.hidden=false;msg.innerHTML='';
    var p=document.createElement('div');p.textContent=t;msg.appendChild(p);
    if(dugme){var b=document.createElement('button');b.type='button';b.textContent=dugme.ad;b.addEventListener('click',dugme.fn);msg.appendChild(b);}
  }
  async function gorAc(id){
    if(G)return;
    var m=bul(id);if(!m)return;
    G={atif:{},taranmis:false,ocrAcik:!!m.ocrAcik,ocrQ:[],m:m,id:id,zoom:1,sayfalar:[],obs:null,pdf:null,url:null,kapali:false,sayfa:1,kayitT:0,raf:0,blob:null,gorev:[]};
    var g=G;
    $('kt-gor-ad').textContent=m.ad;
    sayfaEl.textContent='';
    ic.innerHTML='';msg.hidden=true;
    $('kt-gor-eksi').disabled=$('kt-gor-arti').disabled=false;
    $('kt-ciz-ac').hidden=false;$('kt-ds-ac').hidden=false;$('kt-di-ac').hidden=false;$('kt-sb-ac').hidden=m.tur!=='pdf';ipucuOzet(m);$('kt-ocr-ac').hidden=true;$('kt-ocr-ac').classList.remove('calis');
    $('kt-yan-ac').hidden=false;
    krBasla(m);
    gor.hidden=false;kilitle(true);
    tamEkranIste();duzenIste();
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-gor',kapat);
    try{
      g.blob=await blobOku(id);
      if(g.kapali)return;
      if(!g.blob){mesaj('Dosya bulunamadı.');return;}
      if(m.tur==='pdf')await pdfAc(g);else resimAc(g);
    }catch(e){
      if(!g.kapali)mesaj('Dosya açılamadı.',{ad:'Telefonda aç',fn:function(){paylas(m,g.blob);}});
    }
  }
  function kapat(){
    var g=G;if(!g||g.kapali)return;
    cizKapat(false);yanKapat(true);setTimeout(krBitir,350);ocrBirak();
    g.kapali=true;G=null;
    kaydet(g,true);notYaz(g,true);
    if(g.obs)try{g.obs.disconnect();}catch(e){}
    g.gorev.forEach(function(t){try{t.cancel();}catch(e){}});
    if(g.url)URL.revokeObjectURL(g.url);
    if(g.pdf)try{g.pdf.destroy();}catch(e){}
    if(g.resimS){var rc=g.resimS.canvas,rn=g.resimS.not;if(rc){rc.width=0;rc.height=0;}if(rn){rn.width=0;rn.height=0;}g.img=null;}
    if(g.gorevPdf)try{g.gorevPdf.destroy();}catch(e){}
    ic.innerHTML='';msg.hidden=true;msg.innerHTML='';
    gor.hidden=true;kilitle(false);tamEkranBirak();
    ciz();
  }
  $('kt-gor-geri').addEventListener('click',function(){
    if(!G)return;
    kapat();
    if(window.LEX_GERI)window.LEX_GERI.dus('kt-gor');
  });
  function kaydet(g,hemen){
    if(g.m.tur!=='pdf'||!g.sayfalar.length)return;
    clearTimeout(g.kayitT);
    var yaz=function(){
      g.m.sonSayfa=g.sayfa;
      metaYaz(g.m).catch(function(){});
    };
    if(hemen)yaz();else g.kayitT=setTimeout(yaz,700);
  }
  function zoomDegis(d){
    var g=G;if(!g)return;
    var z=Math.round((g.zoom+d)*100)/100;
    z=Math.max(.5,Math.min(4,z));
    if(z===g.zoom)return;
    g.zoom=z;secTemizle();
    if(g.m.tur==='pdf')yerlestir(g,g.sayfa);else resimOlcek(g);
  }
  // iki parmakla yakınlaştır/uzaklaştır (tarayıcının sayfa zumu yerine belgeyi büyütür)
  var PN=null;
  function pnMesafe(t){var a=t[0],b=t[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1;}
  function pnMerkez(t){var r=kaydir.getBoundingClientRect();return {x:(t[0].clientX+t[1].clientX)/2-r.left,y:(t[0].clientY+t[1].clientY)/2-r.top};}
  kaydir.addEventListener('touchstart',function(e){
    var g=G;if(!g||e.touches.length!==2)return;
    if(CZ.acik&&CZ.ciziyor&&CZ.ciziyor.tip==='pen')return;   // kalem açıkken de iki parmakla zum (kalem yazarken değil)
    if(CZ.acik&&CZ.kalemVar){   // avuç reddi: kalem yakınken / geniş temas varken zum başlamaz
      if(Date.now()-CZ.penT<800)return;
      for(var i=0;i<2;i++){var tc=e.touches[i],ry=Math.max(tc.radiusX||0,tc.radiusY||0);if(ry>22)return;}
    }
    if(CZ.acik)secTemizle();
    var c=pnMerkez(e.touches);
    PN={act:false,d0:pnMesafe(e.touches),c0:c,c:c,f:1,z0:g.zoom,ox:kaydir.scrollLeft+c.x-ic.offsetLeft,oy:kaydir.scrollTop+c.y-ic.offsetTop};
    ic.style.transformOrigin=PN.ox+'px '+PN.oy+'px';ic.style.willChange='transform';
  },{passive:true});
  kaydir.addEventListener('touchmove',function(e){
    if(!PN)return;if(e.touches.length<2)return;
    if(e.cancelable)e.preventDefault();
    var ds=pnMesafe(e.touches),cn=pnMerkez(e.touches);
    if(!PN.act){   // ölü bölge: küçük oynamalar zumu değiştirmez
      if(Math.abs(ds/PN.d0-1)<=.06&&Math.hypot(cn.x-PN.c0.x,cn.y-PN.c0.y)<=12)return;
      PN.act=true;PN.d0=ds;   // eşikte zıplamasın: ölçek 1'den başlar
    }
    var z=Math.max(.5,Math.min(4,PN.z0*ds/PN.d0));
    PN.f=z/PN.z0;PN.c=cn;
    ic.style.transform='translate('+(PN.c.x-PN.c0.x)+'px,'+(PN.c.y-PN.c0.y)+'px) scale('+PN.f+')';
    sayfaEl.textContent=Math.round(z*100)+'%';
  },{passive:false});
  function pnIptal(){   // kalem inince pinch'i geri al, zum değişmez
    if(!PN)return;PN=null;
    ic.style.transform='';ic.style.transformOrigin='';ic.style.willChange='';
    var g=G;if(!g)return;
    sayfaEl.textContent=g.m.tur==='pdf'?'':Math.round(g.zoom*100)+'%';if(g.m.tur==='pdf')sayfaGoster(g);
  }
  function pnBitir(){
    var p=PN,g=G;if(!p)return;PN=null;
    if(CZ.acik)CZ.kay=kaydirParmak();   // kalan parmakla kaydırma zıplamasın
    ic.style.transform='';ic.style.transformOrigin='';ic.style.willChange='';
    if(!g)return;
    var z=Math.round(p.z0*p.f*100)/100;z=Math.max(.5,Math.min(4,z));
    if(Math.abs(z-g.zoom)<.02){sayfaEl.textContent=g.m.tur==='pdf'?'':Math.round(g.zoom*100)+'%';if(g.m.tur==='pdf')sayfaGoster(g);return;}
    var oran=z/g.zoom;g.zoom=z;secTemizle();
    if(g.m.tur==='pdf')yenidenOlcek(g);else resimOlcek(g);
    kaydir.scrollLeft=Math.max(0,p.ox*oran+ic.offsetLeft-p.c.x);
    kaydir.scrollTop=Math.max(0,p.oy*oran+ic.offsetTop-p.c.y);
    if(g.m.tur==='pdf'){sayfaGoster(g);cizGorunur(g);}
  }
  kaydir.addEventListener('touchend',function(e){if(PN&&e.touches.length<2)pnBitir();},{passive:true});
  kaydir.addEventListener('touchcancel',function(){if(PN)pnBitir();},{passive:true});
  $('kt-gor-eksi').addEventListener('click',function(){zoomDegis(-.25);});
  $('kt-gor-arti').addEventListener('click',function(){zoomDegis(.25);});

  // resim
  // resim dosyası, PDF'in tek sayfası gibi işlenir: ekran tuvaline (en çok 2400 px) çizilir, üstüne aynı not katmanı biner;
  // notlar m.not[1] altında PDF sayfa notlarıyla aynı biçimde saklanır
  var RESIM_MAX=2400;
  // EXIF yönü uygulanmış çözümleme: createImageBitmap (varsa), yoksa <img> (tarayıcılar EXIF yönünü kendiliğinden uygular)
  function resimCoz(blob){
    function imgYol(){
      return new Promise(function(ok,hata){
        var url=URL.createObjectURL(blob),im=new Image();
        im.onload=function(){
          if(!im.naturalWidth||!im.naturalHeight){URL.revokeObjectURL(url);hata(new Error('resim'));return;}
          ok({src:im,w:im.naturalWidth,h:im.naturalHeight,kapat:function(){im.onload=im.onerror=null;im.src='';URL.revokeObjectURL(url);}});
        };
        im.onerror=function(){URL.revokeObjectURL(url);hata(new Error('resim'));};
        im.src=url;
      });
    }
    if(window.createImageBitmap){
      return createImageBitmap(blob,{imageOrientation:'from-image'}).then(function(bm){
        if(!bm.width||!bm.height){try{bm.close();}catch(e){}throw new Error('resim');}
        return {src:bm,w:bm.width,h:bm.height,kapat:function(){try{bm.close();}catch(e){}}};
      }).catch(imgYol);
    }
    return imgYol();
  }
  function resimAc(g){
    resimCoz(g.blob).then(function(r){
      if(g.kapali){r.kapat();return;}
      var nw=r.w,nh=r.h,k=Math.min(1,RESIM_MAX/Math.max(nw,nh));
      if(nw*nh*k*k>1.2e7)k=Math.sqrt(1.2e7/(nw*nh));
      var c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(nw*k));c.height=Math.max(1,Math.round(nh*k));
      var cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
      try{cx.drawImage(r.src,0,0,c.width,c.height);}finally{r.kapat();}
      g.nw=c.width;g.nh=c.height;g.img=c;
      var el=document.createElement('div');el.className='kt-sf';el.setAttribute('data-n',1);
      var s={n:1,w:c.width,h:c.height,page:null,el:el,canvas:c,gorev:null,is:0,cw:0,ch:0,oran:1};
      el.appendChild(c);
      g.sayfalar=[s];g.resimS=s;
      ic.innerHTML='';ic.appendChild(el);
      resimOlcek(g);resimAtif(g);
    }).catch(function(){if(!g.kapali)mesaj('Resim açılamadı.',{ad:'Telefonda aç',fn:function(){paylas(g.m,g.blob);}});});
  }
  function resimOlcek(g){
    var s=g.resimS;if(!s||!s.el)return;
    var w=Math.max(120,kaydir.clientWidth-16)*g.zoom;duzLw=kaydir.clientWidth;
    s.cw=Math.round(w);s.oran=w/s.w;s.ch=Math.round(s.h*s.oran);
    s.el.style.width=s.cw+'px';s.el.style.height=s.ch+'px';
    sayfaEl.textContent=Math.round(g.zoom*100)+'%';
    notKatman(g,s);
  }

  // PDF
  async function pdfAc(g){
    mesaj('PDF hazırlanıyor…');
    var lib;
    try{lib=await pdfjsYukle();}
    catch(e){
      if(g.kapali)return;
      mesaj('PDF görüntüleyici ilk kullanımda internetten bir kez yüklenir. İnternete bağlanıp tekrar dene.',{ad:'Telefonda aç',fn:function(){paylas(g.m,g.blob);}});
      return;
    }
    if(g.kapali)return;
    var data=new Uint8Array(await g.blob.arrayBuffer());
    if(g.kapali)return;
    var gorev=lib.getDocument({data:data,wasmUrl:'./',isEvalSupported:false,enableScripting:false});
    g.gorevPdf=gorev;
    gorev.onPassword=function(cb,neden){
      var p=prompt(neden===2?'Parola yanlış. Tekrar dene:':'Bu PDF şifreli. Parolayı gir:');
      if(p===null){try{gorev.destroy();}catch(e){}return;}
      cb(p);
    };
    var pdf;
    try{pdf=await gorev.promise;}
    catch(e){
      if(g.kapali)return;
      var pw=e&&e.name==='PasswordException';
      mesaj(pw?'Şifreli PDF açılmadı.':'PDF açılamadı. Dosya bozuk olabilir.',{ad:'Telefonda aç',fn:function(){paylas(g.m,g.blob);}});
      return;
    }
    if(g.kapali){try{pdf.destroy();}catch(e){}return;}
    g.pdf=pdf;
    // tüm sayfaların boyutu
    var n=pdf.numPages, i;
    for(i=1;i<=n;i++){
      var pg=await pdf.getPage(i);
      if(g.kapali)return;
      var vp=pg.getViewport({scale:1});
      g.sayfalar.push({n:i,w:vp.width,h:vp.height,page:null,el:null,canvas:null,gorev:null,is:0});
      pg.cleanup();
      if(i===1)mesaj('PDF hazırlanıyor… (1 / '+n+')');
    }
    msg.hidden=true;
    var ilk=Math.max(1,Math.min(n,parseInt(g.m.sonSayfa,10)||1));
    g.sayfa=ilk;
    kaydir.addEventListener('scroll',kaydirma,{passive:true});
    g.obs=new IntersectionObserver(function(es){
      es.forEach(function(e){
        var s=g.sayfalar[parseInt(e.target.getAttribute('data-n'),10)-1];
        if(e.isIntersecting)ciziliyor(g,s);else bosalt(s);
      });
    },{root:kaydir,rootMargin:'100% 0px 100% 0px',threshold:0});
    yerlestir(g,ilk);
  }
  function yerlestir(g,git){
    // tüm yer tutucuları (yeniden) kur
    if(g.obs)g.obs.disconnect();
    g.sayfalar.forEach(function(s){bosalt(s);});
    ic.innerHTML='';
    var gen=Math.max(120,kaydir.clientWidth-16)*g.zoom;duzLw=kaydir.clientWidth;
    g.sayfalar.forEach(function(s){
      var el=document.createElement('div');
      el.className='kt-sf';el.setAttribute('data-n',s.n);
      var oran=gen/s.w;
      s.cw=Math.round(gen);s.ch=Math.round(s.h*oran);s.oran=oran;
      el.style.width=s.cw+'px';el.style.height=s.ch+'px';
      s.el=el;ic.appendChild(el);
    });
    kaydir.scrollTop=0;
    var hedef=g.sayfalar[git-1];
    if(hedef)kaydir.scrollTop=Math.max(0,hedef.el.offsetTop-8);
    g.sayfalar.forEach(function(s){g.obs.observe(s.el);});
    sayfaGoster(g);
  }
  function yenidenOlcek(g){
    var gen=Math.max(120,kaydir.clientWidth-16)*g.zoom;duzLw=kaydir.clientWidth;
    g.sayfalar.forEach(function(s){
      if(s.gorev){try{s.gorev.cancel();}catch(e){}s.gorev=null;}
      s.is=0;
      var oran=gen/s.w;s.cw=Math.round(gen);s.ch=Math.round(s.h*oran);s.oran=oran;
      if(s.el){s.el.style.width=s.cw+'px';s.el.style.height=s.ch+'px';}
      if(s.canvas){if(s.eskiC){s.eskiC.width=0;s.eskiC.height=0;if(s.eskiC.parentNode)s.eskiC.parentNode.removeChild(s.eskiC);}s.eskiC=s.canvas;s.canvas=null;}
    });
  }
  function cizGorunur(g){g.sayfalar.forEach(function(s){if(s.el&&isGorunur(g,s))ciziliyor(g,s);else if(s.eskiC)bosalt(s);});}
  function sayfaGoster(g){
    sayfaEl.textContent=g.sayfa+' / '+g.sayfalar.length;
  }
  function kaydirma(){
    var g=G;if(!g||g.raf||!g.sayfalar.length)return;
    g.raf=requestAnimationFrame(function(){
      g.raf=0;
      if(G!==g)return;
      var y=kaydir.scrollTop+kaydir.clientHeight*0.35, bulunan=1, l=g.sayfalar, a=0, b=l.length-1;
      while(a<=b){
        var o=(a+b)>>1;
        if(l[o].el.offsetTop<=y){bulunan=l[o].n;a=o+1;}else b=o-1;
      }
      if(kaydir.scrollTop>0&&kaydir.scrollTop+kaydir.clientHeight>=kaydir.scrollHeight-2)bulunan=l[l.length-1].n;
      if(bulunan!==g.sayfa){g.sayfa=bulunan;sayfaGoster(g);kaydet(g,false);}
    });
  }
  var JET=0;
  async function ciziliyor(g,s){
    if(g.kapali||s.canvas||s.is)return;
    var j=s.is=++JET;
    try{
      var page=await g.pdf.getPage(s.n);
      if(g.kapali||s.is!==j||!s.el||!s.el.isConnected||!isGorunur(g,s)){if(s.is===j)s.is=0;try{page.cleanup();}catch(e){}return;}
      var dpr=Math.min(window.devicePixelRatio||1,2);
      var olcek=s.oran*dpr;
      var px=s.w*olcek*s.h*olcek;
      if(px>16e6)olcek*=Math.sqrt(16e6/px);
      var vp=page.getViewport({scale:olcek});
      var c=document.createElement('canvas');
      c.width=Math.max(1,Math.floor(vp.width));c.height=Math.max(1,Math.floor(vp.height));
      var gorev=page.render({canvasContext:c.getContext('2d'),viewport:vp});
      s.gorev=gorev;g.gorev.push(gorev);
      try{await gorev.promise;}finally{g.gorev=g.gorev.filter(function(t){return t!==gorev;});}
      if(g.kapali||s.is!==j){return;}
      s.gorev=null;s.canvas=c;s.el.insertBefore(c,s.el.firstChild);if(s.eskiC){s.eskiC.width=0;s.eskiC.height=0;if(s.eskiC.parentNode)s.eskiC.parentNode.removeChild(s.eskiC);s.eskiC=null;}s.is=0;notKatman(g,s);atifKatman(g,s);
      try{page.cleanup();}catch(e){}
    }catch(e){
      if(s.is===j){s.is=0;s.gorev=null;}
    }
  }
  function isGorunur(g,s){
    var r=s.el.getBoundingClientRect(), k=kaydir.getBoundingClientRect(), h=k.height;
    return r.bottom>k.top-h&&r.top<k.bottom+h;
  }
  function bosalt(s){
    if(!s)return;
    s.is=0;
    if(s.gorev){try{s.gorev.cancel();}catch(e){}s.gorev=null;}
    if(s.canvas){s.canvas.width=0;s.canvas.height=0;if(s.canvas.parentNode)s.canvas.parentNode.removeChild(s.canvas);s.canvas=null;}
    if(s.eskiC){s.eskiC.width=0;s.eskiC.height=0;if(s.eskiC.parentNode)s.eskiC.parentNode.removeChild(s.eskiC);s.eskiC=null;}
    if(s.not){s.not.width=0;s.not.height=0;if(s.not.parentNode)s.not.parentNode.removeChild(s.not);s.not=null;}
    if(s.atk){if(s.atk.parentNode)s.atk.parentNode.removeChild(s.atk);s.atk=null;}
  }




  // ---------- sayaç açılmadan çalışma: gizli kronometre ----------
  var KR={aktif:0,son:0,dosya:null,ders:'',t:0},KR_K='lex-pdf-sure',ESIK=180000,BOS=600000;
  function sayacCalisiyor(){try{var d=JSON.parse(localStorage.getItem('pm-durum')||'null');return !!(d&&d.calisiyor);}catch(e){return false;}}
  function krKaydet(){try{if(KR.dosya&&KR.aktif>=ESIK)localStorage.setItem(KR_K,JSON.stringify({aktif:KR.aktif,ad:KR.ad,ders:KR.ders,t:Date.now()}));}catch(e){}}
  function krBasla(m){KR={aktif:0,son:Date.now(),dosya:m.id,ad:m.ad,ders:m.ders||'',t:Date.now()};}
  function etkin(){if(KR.dosya)KR.son=Date.now();}
  ['pointerdown','wheel','keydown','scroll'].forEach(function(o){gor.addEventListener(o,etkin,{passive:true,capture:true});});
  setInterval(function(){
    if(!KR.dosya||!G||gor.hidden)return;
    var simdi=Date.now(),adim=Math.min(simdi-KR.t,10000);KR.t=simdi;
    if(document.visibilityState!=='visible'||simdi-KR.son>BOS||sayacCalisiyor())return;
    KR.aktif+=adim;if(KR.aktif>=ESIK)krKaydet();
  },5000);
  document.addEventListener('visibilitychange',function(){if(KR.dosya){KR.t=Date.now();if(document.visibilityState!=='visible')krKaydet();}});
  function krBitir(){
    var k=KR;KR={aktif:0,dosya:null};
    try{localStorage.removeItem(KR_K);}catch(e){}
    if(k.aktif>=ESIK)sureSor({aktif:k.aktif,ad:k.ad,ders:k.ders});
  }
  var SURE=null;
  function sureSor(k){
    var dk=Math.max(1,Math.round(k.aktif/60000));SURE={dk:dk,sec:''};
    $('kt-sure-dk').textContent=dk+' dk';
    $('kt-sure-ac').textContent='“'+(k.ad||'Dosya')+'” açıkken sayaç kapalıydı. Bu süreyi çalışmana eklemek için dersini seç ya da genel çalışma olarak kaydet; eklemek istemezsen kartı kapat.';
    var L=dersler().filter(function(x){return x!==DIGER;});
    if(k.ders&&k.ders!==DIGER&&L.indexOf(k.ders)<0)L.unshift(k.ders);
    if(k.ders&&L.indexOf(k.ders)>0){L.splice(L.indexOf(k.ders),1);L.unshift(k.ders);}
    $('kt-sure-d').innerHTML=L.map(function(d){return '<button type="button" class="kt-eb" role="radio" aria-checked="false" data-d="'+esc(d)+'">'+esc(d)+(d===k.ders?'<small>bu dosyanın dersi</small>':'')+'</button>';}).join('');
    var ilk=k.ders&&$('kt-sure-d').querySelector('[data-d]');if(ilk&&ilk.getAttribute('data-d')===k.ders){ilk.classList.add('on');ilk.setAttribute('aria-checked','true');SURE.sec=k.ders;}
    $('kt-sure').hidden=false;
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-sure',function(){sureKapat(null,true);});
  }
  function sureKapat(ders,geriden){
    if(!SURE)return;var s=SURE;SURE=null;
    $('kt-sure').hidden=true;
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-sure');
    if(!ders)return;   /* kaydırarak, arka plana dokunarak ya da geri tuşuyla kapatınca kaydedilmez */
    try{if(window.LEX_KAYIT_EKLE)window.LEX_KAYIT_EKLE(s.dk,ders);}catch(e){}
    bildir(s.dk+' dk “'+ders+'” olarak çalışmana eklendi.');
  }
  $('kt-sure-d').addEventListener('click',function(e){var b=e.target.closest('[data-d]');if(!b||!SURE)return;SURE.sec=b.getAttribute('data-d');[].forEach.call(this.querySelectorAll('[data-d]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on?'true':'false');});});
  $('kt-sure-kaydet').addEventListener('click',function(){if(!SURE)return;sureKapat(SURE.sec||'Genel çalışma');});
  $('kt-sure-genel').addEventListener('click',function(){sureKapat('Genel çalışma');});
  $('kt-sure').addEventListener('click',function(e){if(e.target.getAttribute('data-kapat'))sureKapat(null);});
  // uygulama PDF açıkken kapandıysa: sonraki açılışta sor
  setTimeout(function(){try{var k=JSON.parse(localStorage.getItem(KR_K)||'null');if(k&&k.aktif>=ESIK&&Date.now()-k.t<12*3600000){localStorage.removeItem(KR_K);sureSor(k);}else if(k)localStorage.removeItem(KR_K);}catch(e){}},2500);
  // ---------- yan yana: PDF solda, mevzuat sağda (yatay tablet / bilgisayar) ----------
  var govde=document.createElement('div');govde.className='kt-gor-govde';
  kaydir.parentNode.insertBefore(govde,kaydir);govde.appendChild(kaydir);
  var yanP=document.createElement('div');yanP.className='kt-yan';yanP.id='kt-yan';govde.appendChild(yanP);
  ['kt-ciz-ac','kt-ciz-bar','kt-ciz-fly','kt-ciz-ipucu'].forEach(function(k){govde.appendChild($(k));});
  var yanBtn=$('kt-yan-ac'),mvYer=null;
  function yanAc(){
    var mv=$('pg-mevzuat');if(!mv||!G)return;
    if(!mvYer){mvYer=document.createComment('mv');mv.parentNode.insertBefore(mvYer,mv);}
    yanP.appendChild(mv);gor.classList.add('yan');yanBtn.setAttribute('aria-pressed','true');
    try{if(window.LEX_MV)window.LEX_MV();}catch(e){}
    var g=G;if(g&&g.m.tur==='pdf'&&g.sayfalar.length)yerlestir(g,g.sayfa);else if(g)resimOlcek(g);
  }
  function yanKapat(sessiz){
    var mv=$('pg-mevzuat');
    if(mv&&mvYer&&mv.parentNode===yanP)mvYer.parentNode.insertBefore(mv,mvYer.nextSibling);
    var acikti=gor.classList.contains('yan');gor.classList.remove('yan');yanBtn.setAttribute('aria-pressed','false');
    if(sessiz)return;
    var g=G;if(acikti&&g&&g.m.tur==='pdf'&&g.sayfalar.length)yerlestir(g,g.sayfa);else if(acikti&&g)resimOlcek(g);
  }
  yanBtn.addEventListener('click',function(){if(gor.classList.contains('yan'))yanKapat();else yanAc();});
  // ---------- PDF üzerine not (kalem, fosforlu, altını çiz, boya, damga, silgi) ----------
  // Kayıt biçimi (geriye uyumlu): {t:'k|f|c|b|d', r:renk, w:kalınlık(sayfa genişliği oranı), p:[x,y,...] (0-1 oranlı)}
  // İsteğe bağlı alanlar: q (kalem baskı çarpanları, nokta başına), d (damga adı; t='d')
  var DMG={"d": {"unlem": "M 9.5 5.5 A 2.5 2.5 0 0 1 14.5 5.5 L 14.5 12 A 2.5 2.5 0 0 1 9.5 12 Z M 12 16.2 A 2.3 2.3 0 0 1 12 20.8 A 2.3 2.3 0 0 1 12 16.2 Z", "simsek": "M 16 2 L 13 9.5 L 19 9.5 L 9.5 22 L 11 13.5 L 5 13.5 L 14 2 Z", "tokmak": "M 19.52 9.28 Q 20.51 10.27 19.52 11.26 L 17.26 13.52 Q 16.27 14.51 15.28 13.52 L 9.48 7.72 Q 8.49 6.73 9.48 5.74 L 11.74 3.48 Q 12.73 2.49 13.72 3.48 Z M 6.86 18.12 L 4.88 16.14 L 11.74 9.28 L 13.72 11.26 Z M 3 20.6 Q 3 19.8 3.8 19.8 L 20.2 19.8 Q 21 19.8 21 20.6 L 21 21.4 Q 21 22.2 20.2 22.2 L 3.8 22.2 Q 3 22.2 3 21.4 Z", "yildiz": "M 12 2 L 14.76 8.8 L 22.08 9.32 L 16.47 14.05 L 18.23 21.18 L 12 17.3 L 5.77 21.18 L 7.53 14.05 L 1.92 9.32 L 9.24 8.8 Z", "soru": "M 6.74 10.42 A 5.6 5.6 0 1 1 13.6 13.87 L 13.6 15.2 L 10.4 15.2 L 10.4 10.29 A 2.4 2.4 0 0 0 13.6 10.29 A 2.4 2.4 0 1 0 9.74 9.32 Z M 12 17.2 A 2 2 0 0 1 12 21.2 A 2 2 0 0 1 12 17.2 Z", "onay": "M 5.14 11.26 L 9.53 15.64 L 18.79 5.33 L 21.61 7.87 L 9.67 21.16 L 2.46 13.94 Z"}, "ad": {"unlem": "Ünlem", "simsek": "Şimşek", "tokmak": "Tokmak", "yildiz": "Yıldız", "soru": "Soru", "onay": "Onay"}};
  var CZ={acik:false,arac:'k',renk:{k:'#1A237E',f:'#FFE600',c:'#C62828',b:'#FFE600',d:'#C62828',g:'#1A237E'},damga:'unlem',kalemVar:false,ciziyor:null,parmak:{},geri:[],yazT:0,cv:null,penT:0};
  var RENK={k:['#111111','#1A237E','#C62828','#2E7D32','#762B37'],f:['#FFE600','#3DFF6E','#FF4FA8','#2EC5FF','#FF9A2E','#B388FF'],c:['#C62828','#762B37','#1A5FD0','#2F8A5F','#111111','#C99A2E'],b:['#FFE600','#FF9A2E','#C62828','#E0508F','#B388FF','#2E7BE0','#2EC5FF','#2F8A5F','#C99A2E','#762B37','#8A8F9C','#111111'],g:['#111111','#1A237E','#C62828','#2E7D32','#762B37','#C99A2E'],d:['#C62828','#762B37','#C99A2E','#2F8A5F','#1A237E','#111111']};
  // ---- geometrik şekiller (çember, 3B cisimler) ----
// SEKIL: geometrik tel-kafes sekiller (Canvas 2D). ES5, saf (DOM yok).
var SEKIL = (function () {
  var PI = Math.PI;

  function nb(x0, y0, x1, y1) {
    var l = Math.min(x0, x1), r = Math.max(x0, x1), t = Math.min(y0, y1), b = Math.max(y0, y1);
    return { l: l, r: r, t: t, b: b, w: r - l, h: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
  }

  // Sekil parametreleri (ciz ve kontur ortak kullanir)
  function geo(ad, B) {
    var l = B.l, r = B.r, t = B.t, b = B.b, w = B.w, h = B.h, g = { ad: ad }, m = Math.min(w, h);
    var ry, ox, oy, fw, fh, s;
    if (ad === 'cember') {
      g.cx = B.cx; g.cy = B.cy; g.rx = w / 2; g.ry = h / 2;
    } else if (ad === 'kure') {
      g.cx = B.cx; g.cy = B.cy; g.rx = g.ry = m / 2; g.ery = g.rx * 0.3;
    } else if (ad === 'kup') {
      s = m / 1.35; ox = oy = 0.35 * s;
      l = B.cx - (s + ox) / 2; t = B.cy - (s + oy) / 2;
      g.v = cuboid(l, t, s, s, ox, oy);
    } else if (ad === 'prizma') {
      ox = oy = 0.3 * m;
      g.v = cuboid(l, t, w - ox, h - oy, ox, oy);
    } else if (ad === 'silindir') {
      ry = Math.min(0.11 * w, 0.15 * h);
      g.cx = B.cx; g.rx = w / 2; g.ry = ry; g.l = l; g.r = r; g.yt = t + ry; g.yb = b - ry;
    } else if (ad === 'koni') {
      ry = Math.min(0.11 * w, 0.15 * h);
      g.cx = B.cx; g.rx = w / 2; g.ry = ry; g.l = l; g.r = r; g.t = t; g.yb = b - ry;
    } else if (ad === 'piramit') {
      ox = 0.3 * w; oy = 0.28 * h;
      g.FL = [l, b]; g.FR = [r - ox, b]; g.BL = [l + ox, b - oy]; g.BR = [r, b - oy]; g.A = [B.cx, t];
    } else if (ad === 'dikucgen') {          // v282: düzlem şekiller (dik açı solda altta)
      g.pg = [[l, t], [l, b], [r, b]]; g.dik = [l, b, 1, -1];
    } else if (ad === 'eskenar') {            // kutuya sığan en büyük eşkenar üçgen (taban altta)
      s = Math.min(w, h / 0.8660254); var e0 = B.cx - s / 2, eb = B.cy + s * 0.8660254 / 2;
      g.pg = [[e0, eb], [e0 + s, eb], [B.cx, eb - s * 0.8660254]]; g.cent = 3;
    } else if (ad === 'ikizkenar') {
      g.pg = [[l, b], [r, b], [B.cx, t]]; g.ikiz = 1;
    } else if (ad === 'cesitkenar') {
      g.pg = [[l, b], [r, b], [l + 0.72 * w, t]];
    } else if (ad === 'kare') {
      g.pg = [[l, t], [r, t], [r, b], [l, b]];
    } else if (ad === 'dikdortgen') {
      g.pg = [[l, t], [r, t], [r, b], [l, b]];
    } else if (ad === 'ucgen') {
      ox = 0.3 * w; oy = 0.28 * h; fw = w - ox; fh = h - oy;
      g.FL = [l, b]; g.FR = [l + fw, b]; g.FT = [l + fw / 2, t + oy];
      g.BL = [l + ox, b - oy]; g.BR = [r, b - oy]; g.BT = [l + ox + fw / 2, t];
    } else return null;
    return g;
  }

  // Kup/dikdortgen prizma kose noktalari: on yuz (l,t+oy, fw x fh), arka yuz (+ox,-oy)
  function cuboid(l, t, fw, fh, ox, oy) {
    var ft = t + oy;
    return {
      FTL: [l, ft], FTR: [l + fw, ft], FBL: [l, ft + fh], FBR: [l + fw, ft + fh],
      BTL: [l + ox, t], BTR: [l + fw + ox, t], BBL: [l + ox, t + fh], BBR: [l + fw + ox, t + fh]
    };
  }

  function path(ctx, pts, close) {
    var i;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
    ctx.stroke();
  }
  function lines(ctx, list) { // list: [[p,q],[p,q]...]
    var i;
    ctx.beginPath();
    for (i = 0; i < list.length; i++) { ctx.moveTo(list[i][0][0], list[i][0][1]); ctx.lineTo(list[i][1][0], list[i][1][1]); }
    ctx.stroke();
  }
  function arc(ctx, cx, cy, rx, ry, a0, a1) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, a0, a1, false); ctx.stroke();
  }
  function dash(ctx, lw, on) { ctx.setLineDash(on ? [lw * 3, lw * 2.5] : []); }

  function ciz(ctx, ad, x0, y0, x1, y1, lw, renk) {
    var B = nb(x0, y0, x1, y1);
    if (B.w < 2 || B.h < 2) return;
    var g = geo(ad, B);
    if (!g) return;
    var v = g.v;
    ctx.save();
    ctx.strokeStyle = renk; ctx.fillStyle = renk; ctx.lineWidth = lw;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    if (g.pg) {
      path(ctx, g.pg, true);
      var ms = Math.max(lw * 4, Math.min(B.w, B.h) * 0.09);
      if (g.dik) { // dik açı işareti: küçük kare
        var dx = g.dik[0], dy = g.dik[1];
        ctx.save(); ctx.lineWidth = Math.max(1, lw * 0.7);
        path(ctx, [[dx, dy - ms], [dx + ms, dy - ms], [dx + ms, dy]]); ctx.restore();
      }
      if (g.ikiz || g.cent) { // eşit kenar çentikleri (ikizkenar: iki yan kenar · eşkenar: üç kenar)
        var P = g.pg, ti = Math.max(lw * 3, Math.min(B.w, B.h) * 0.05);
        ctx.save(); ctx.lineWidth = Math.max(1, lw * 0.8);
        (g.cent ? [[P[0], P[1]], [P[0], P[2]], [P[1], P[2]]] : [[P[0], P[2]], [P[1], P[2]]]).forEach(function (e) {
          var mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2, vx = e[1][0] - e[0][0], vy = e[1][1] - e[0][1], L = Math.sqrt(vx * vx + vy * vy) || 1;
          var nx = -vy / L * ti, ny = vx / L * ti;
          lines(ctx, [[[mx - nx, my - ny], [mx + nx, my + ny]]]);
        });
        ctx.restore();
      }
    } else if (ad === 'cember' || ad === 'kure') {
      arc(ctx, g.cx, g.cy, g.rx, g.ry, 0, 2 * PI);
      if (ad === 'cember') {
        ctx.beginPath(); ctx.arc(g.cx, g.cy, lw * 1.2, 0, 2 * PI); ctx.fill();
      } else {
        arc(ctx, g.cx, g.cy, g.rx, g.ery, 0, PI);
        dash(ctx, lw, true); arc(ctx, g.cx, g.cy, g.rx, g.ery, PI, 2 * PI); dash(ctx, lw, false);
      }
    } else if (ad === 'kup' || ad === 'prizma') {
      path(ctx, [v.FTL, v.FTR, v.FBR, v.FBL], true);
      path(ctx, [v.FTL, v.BTL, v.BTR, v.BBR, v.FBR]);
      lines(ctx, [[v.FTR, v.BTR]]);
      dash(ctx, lw, true);
      path(ctx, [v.FBL, v.BBL, v.BBR]);
      lines(ctx, [[v.BBL, v.BTL]]);
      dash(ctx, lw, false);
    } else if (ad === 'silindir') {
      arc(ctx, g.cx, g.yt, g.rx, g.ry, 0, 2 * PI);
      lines(ctx, [[[g.l, g.yt], [g.l, g.yb]], [[g.r, g.yt], [g.r, g.yb]]]);
      arc(ctx, g.cx, g.yb, g.rx, g.ry, 0, PI);
      dash(ctx, lw, true); arc(ctx, g.cx, g.yb, g.rx, g.ry, PI, 2 * PI); dash(ctx, lw, false);
    } else if (ad === 'koni') {
      lines(ctx, [[[g.cx, g.t], [g.l, g.yb]], [[g.cx, g.t], [g.r, g.yb]]]);
      arc(ctx, g.cx, g.yb, g.rx, g.ry, 0, PI);
      dash(ctx, lw, true);
      arc(ctx, g.cx, g.yb, g.rx, g.ry, PI, 2 * PI);
      lines(ctx, [[[g.cx, g.t], [g.cx, g.yb]]]);
      dash(ctx, lw, false);
      ctx.beginPath(); ctx.arc(g.cx, g.yb, lw * 1.2, 0, 2 * PI); ctx.fill();
    } else if (ad === 'piramit') {
      path(ctx, [g.A, g.FL, g.FR], true);
      lines(ctx, [[g.FR, g.BR], [g.A, g.BR]]);
      dash(ctx, lw, true);
      path(ctx, [g.FL, g.BL, g.BR]);
      lines(ctx, [[g.A, g.BL]]);
      dash(ctx, lw, false);
    } else if (ad === 'ucgen') {
      path(ctx, [g.FL, g.FR, g.FT], true);
      path(ctx, [g.FR, g.BR, g.BT, g.FT]);
      dash(ctx, lw, true);
      path(ctx, [g.FL, g.BL, g.BR]);
      lines(ctx, [[g.BL, g.BT]]);
      dash(ctx, lw, false);
    }
    ctx.restore();
  }

  function sample(out, cx, cy, rx, ry, a0, a1, n) {
    var i, a;
    for (i = 0; i <= n; i++) { a = a0 + (a1 - a0) * i / n; out.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a)); }
  }

  function hull(pts) { // pts: [[x,y],...] -> flat array (monotone chain)
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var lo = [], up = [], i, out = [];
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    for (i = 0; i < p.length; i++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    lo.pop(); up.pop(); lo = lo.concat(up);
    for (i = 0; i < lo.length; i++) out.push(lo[i][0], lo[i][1]);
    return out;
  }

  function kontur(ad, x0, y0, x1, y1) {
    var B = nb(x0, y0, x1, y1), g = geo(ad, B), o = [], k;
    if (!g) return o;
    if (g.pg) { for (k = 0; k < g.pg.length; k++) o.push(g.pg[k][0], g.pg[k][1]); return o; }
    if (ad === 'cember' || ad === 'kure') { sample(o, g.cx, g.cy, g.rx, g.ry, 0, 2 * PI, 48); o.length -= 2; return o; }
    if (ad === 'silindir') {
      sample(o, g.cx, g.yt, g.rx, g.ry, PI, 2 * PI, 24);   // ust yay (soldan saga)
      sample(o, g.cx, g.yb, g.rx, g.ry, 0, PI, 24);        // alt on yay (sagdan sola)
      return o;
    }
    if (ad === 'koni') {
      o.push(g.cx, g.t);
      sample(o, g.cx, g.yb, g.rx, g.ry, 0, PI, 24);
      return o;
    }
    if (ad === 'kup' || ad === 'prizma') {
      var v = g.v, pts = [];
      for (k in v) pts.push(v[k]);
      return hull(pts);
    }
    var q = [];
    for (k in g) if (g[k] instanceof Array) q.push(g[k]);
    return hull(q);
  }

  return {
    sira: ['kare', 'dikdortgen', 'cember'],
    ad: { dikucgen: 'Dik üçgen', eskenar: 'Eşkenar üçgen', ikizkenar: 'İkizkenar üçgen', cesitkenar: 'Çeşitkenar üçgen', kare: 'Kare', dikdortgen: 'Dikdörtgen', cember: 'Çember', kup: 'Küp', prizma: 'Dikdörtgenler prizması', silindir: 'Silindir', koni: 'Koni', kure: 'Küre', piramit: 'Piramit', ucgen: 'Üçgen prizma' },
    kareMi: { cember: 1, kure: 1, kare: 1 },
    oran: { eskenar: 0.8660254 },
    ikon: {
      dikucgen: 'M5 4v15h15zM5 15.5h3.5V19',
      eskenar: 'M3.5 19.5h17L12 4.8zM12 18v3M6.6 11.2l2.4 1.4M17.4 11.2l-2.4 1.4',
      ikizkenar: 'M5 20h14L12 3zM7.6 11.6l1.5.6M16.4 11.6l-1.5.6',
      cesitkenar: 'M3 19.5h18L15.5 5z',
      kare: 'M5 5h14v14H5z',
      dikdortgen: 'M2.5 7h19v10h-19z',
      cember: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6',
      kup: 'M3 9h12v12H3zM3 9l6-6h12v12l-6 6M15 9l6-6',
      prizma: 'M2 10h14v11H2zM2 10l6-5h14v11l-6 5M16 10l6-5',
      silindir: 'M5 6a7 2.5 0 1 0 14 0a7 2.5 0 1 0-14 0M5 6v12M19 6v12M5 18a7 2.5 0 0 0 14 0',
      koni: 'M12 3L4 18M12 3l8 15M4 18a8 2.8 0 0 0 16 0',
      kure: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12a9 3 0 0 0 18 0',
      piramit: 'M12 3L2 20h14zM16 20l6-5L12 3',
      ucgen: 'M2 20h14l-7-10zM16 20l6-5l-7-10l-6 5'
    },
    ciz: ciz,
    kontur: kontur
  };
})();
  var KAL={k:.0024,f:.022,c:.0032,b:.0018,d:.06,g:.0022};
  var KAT=[.55,1,1.8],KAT_AD=['İnce','Orta','Kalın'],KAT_K='lex-ciz-kalin';
  // kalınlık artık sürekli bir çarpan (ses sürgüsü gibi kama biçimli sürgüyle); eski 3 kademeli seçim taşınır
  var KF_MIN=.4,KF_MAX=2.6,KF_K='lex-ciz-kalin2',KF={k:1,f:1,c:1,g:1};
  try{var kf=JSON.parse(localStorage.getItem(KF_K)||'null');
    if(kf&&typeof kf==='object')['k','f','c','g'].forEach(function(a){if(typeof kf[a]==='number'&&kf[a]>=KF_MIN&&kf[a]<=KF_MAX)KF[a]=kf[a];});
    else{var ks=JSON.parse(localStorage.getItem(KAT_K)||'null');if(ks&&typeof ks==='object')['k','f','c','g'].forEach(function(a){if(ks[a]===0||ks[a]===1||ks[a]===2)KF[a]=KAT[ks[a]];});}
  }catch(x){}
  function kfS(f){return Math.log(f/KF_MIN)/Math.log(KF_MAX/KF_MIN);}
  function sKf(v){return KF_MIN*Math.pow(KF_MAX/KF_MIN,Math.max(0,Math.min(1,v)));}
  // kalem ucu (standart / dolma), boya dolgusu (saydam / tam), şekil türü: cihazda hatırlanır
  var AYAR_K='lex-ciz-ayar',AYAR={uc:'s',dolu:0,sekil:'kup'};
  try{var ay=JSON.parse(localStorage.getItem(AYAR_K)||'null');if(ay){if(ay.uc==='d')AYAR.uc='d';if(ay.dolu===1)AYAR.dolu=1;if(typeof ay.sekil==='string')AYAR.sekil=ay.sekil;}}catch(x){}
  function ayarYaz(){try{localStorage.setItem(AYAR_K,JSON.stringify(AYAR));}catch(x){}}
  function kalinlik(t){return KF[t]===undefined?KAL[t]:Math.round(KAL[t]*KF[t]*1e5)/1e5;}
  var P2={};
  function dp(ad){return P2[ad]||(P2[ad]=new Path2D(DMG.d[ad]));}
  var bar=$('kt-ciz-bar'),acBtn=$('kt-ciz-ac'),ipucu=$('kt-ciz-ipucu');
  function notlar(g){if(!g.m.not||typeof g.m.not!=='object')g.m.not={};return g.m.not;}
  function notKatman(g,s){
    if(!s.el||!s.canvas)return;
    var c=s.not;
    if(!c){c=document.createElement('canvas');c.className='kt-not';s.not=c;}
    if(c.parentNode!==s.el)s.el.appendChild(c);
    var dpr=Math.min(window.devicePixelRatio||1,2);
    c.width=Math.max(1,Math.round(s.cw*dpr));c.height=Math.max(1,Math.round(s.ch*dpr));
    notCiz(g,s);
  }
  // yumuşatılmış yol (orta nokta eğrileri); ilk parça p0'dan başlar
  function yol(ctx,p,W,H){
    ctx.moveTo(p[0]*W,p[1]*H);
    if(p.length<=6){for(var i=2;i<p.length;i+=2)ctx.lineTo(p[i]*W,p[i+1]*H);return;}
    for(var i=2;i<p.length-2;i+=2){var mx=(p[i]+p[i+2])/2*W,my=(p[i+1]+p[i+3])/2*H;ctx.quadraticCurveTo(p[i]*W,p[i+1]*H,mx,my);}
    ctx.lineTo(p[p.length-2]*W,p[p.length-1]*H);
  }
  // baskılı kalemde parça parça çizim: k. noktanın eğrisi (1<=k<=n-2) ve son düz parça
  function parca(ctx,p,q,k,W,H,w){
    var x0=p[2*k-2]*W,y0=p[2*k-1]*H,x1=p[2*k]*W,y1=p[2*k+1]*H,x2=p[2*k+2]*W,y2=p[2*k+3]*H;
    var ax=k===1?x0:(x0+x1)/2,ay=k===1?y0:(y0+y1)/2;
    ctx.lineWidth=Math.max(1,w*W*(q&&q[k]?q[k]:1));
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(x1,y1,(x1+x2)/2,(y1+y2)/2);ctx.stroke();
  }
  function sonParca(ctx,p,q,W,H,w){
    var n=p.length/2;if(n<3)return;
    var ax=(p[2*n-4]+p[2*n-2])/2*W,ay=(p[2*n-3]+p[2*n-1])/2*H;
    ctx.lineWidth=Math.max(1,w*W*(q&&q[n-1]?q[n-1]:1));
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(p[2*n-2]*W,p[2*n-1]*H);ctx.stroke();
  }
  // mühürler: ince çizgili, zarif simgeler (24 birimlik kutuda). c: {d:yol, w:çizgi kalınlığı, f:dolgu saydamlığı} / {o:[x,y,r]} nokta · l: düz çizgi
  var MH={
    onay:{ad:'Onay',c:[{d:'M5.4 12.7l4.2 4.3 9.2-9.6',w:1.5}]},
    unlem:{ad:'Ünlem',c:[{d:'M12 4.4v10.2',w:1.6},{o:[12,19.2,1.2]}]},
    soru:{ad:'Soru',c:[{d:'M8.4 8.4a3.6 3.6 0 1 1 5.6 3c-1.3.8-2 1.6-2 3v1',w:1.6},{o:[12,19.6,1.2]}]},
    yildiz:{ad:'Yıldız',c:[{d:'M12 3.7l2.45 5.2 5.7.72-4.2 3.93 1.08 5.65L12 16.45 6.97 19.2l1.08-5.65-4.2-3.93 5.7-.72z',w:1.1,f:.2}]},
    simsek:{ad:'Şimşek',c:[{d:'M13.8 2.8 6.4 13.3h5.3l-1.5 7.9 7.4-10.9h-5.3z',w:1.1,f:.2}]},
    tokmak:{ad:'Tokmak',c:[{d:'M12.98 3.5 16.1 6.62 9.02 13.7 5.9 10.58z',w:1.2,f:.2},{d:'M15.1 7.6 12 4.5M10 12.7 6.9 9.6',w:.9},{d:'M12.6 10.2l6.9 6.9',w:1.6},{d:'M3.8 20.4h8.4',w:1.5}]}
  };
  var MH_SIRA=['onay','unlem','soru','yildiz','simsek','tokmak'];
  function mhCiz(ctx,ad,renk){
    var D=MH[ad];if(!D)return;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=renk;ctx.fillStyle=renk;
    (D.c||[]).forEach(function(o){
      if(o.o){ctx.beginPath();ctx.arc(o.o[0],o.o[1],o.o[2],0,Math.PI*2);ctx.fill();return;}
      var P=new Path2D(o.d);
      if(o.f){ctx.globalAlpha=o.f;ctx.fill(P);ctx.globalAlpha=1;}
      ctx.lineWidth=o.w;ctx.stroke(P);
    });
    (D.l||[]).forEach(function(l){ctx.lineWidth=l[4]||1;ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(l[2],l[3]);ctx.stroke();});
    ctx.restore();
  }
  function damgaCiz(ctx,st,W,H){
    if(MH[st.d]){var s0=st.w*W/24;ctx.save();ctx.translate(st.p[0]*W,st.p[1]*H);ctx.scale(s0,s0);ctx.translate(-12,-12);mhCiz(ctx,st.d,st.r);ctx.restore();return;}
    if(!DMG.d[st.d])return;
    var s=st.w*W/24;ctx.save();ctx.translate(st.p[0]*W,st.p[1]*H);ctx.scale(s,s);ctx.translate(-12,-12);
    ctx.fillStyle=st.r;ctx.fill(dp(st.d));ctx.restore();
  }
  function cizgi(ctx,st,W,H,canli){
    var p=st.p;if(!p||p.length<2)return;
    if(st.t==='d'){damgaCiz(ctx,st,W,H);return;}
    if(st.t==='g'){if(typeof SEKIL!=='undefined'&&p.length>=4)SEKIL.ciz(ctx,st.g,p[0]*W,p[1]*H,p[2]*W,p[3]*H,Math.max(1,st.w*W),st.r);return;}
    ctx.save();
    ctx.lineCap=st.t==='f'?'butt':'round';ctx.lineJoin='round';
    ctx.strokeStyle=st.r;ctx.lineWidth=Math.max(1,st.w*W);
    if(st.t==='b'){
      if(p.length>=6){
        ctx.beginPath();yol(ctx,p,W,H);ctx.closePath();
        ctx.fillStyle=st.r;
        if(st.o===1){ctx.globalAlpha=.95;ctx.fill();}
        else if(st.o===0){ctx.globalAlpha=.55;if(!canli)ctx.globalCompositeOperation='multiply';ctx.fill();ctx.globalCompositeOperation='source-over';}
        else{ctx.globalAlpha=.35;ctx.fill();}
        if(!st.y){ctx.globalAlpha=.9;ctx.stroke();}
      }
      ctx.restore();return;
    }
    if(st.t==='f'){ctx.globalAlpha=.55;if(!canli)ctx.globalCompositeOperation='multiply';}
    if(st.t==='k'&&st.q&&p.length>=6){
      var n=p.length/2;for(var k=1;k<n-1;k++)parca(ctx,p,st.q,k,W,H,st.w);
      sonParca(ctx,p,st.q,W,H,st.w);ctx.restore();return;
    }
    ctx.beginPath();ctx.moveTo(p[0]*W,p[1]*H);
    if(p.length===2)ctx.lineTo(p[0]*W+.1,p[1]*H);
    else if(st.t==='k'&&p.length>6)yol(ctx,p,W,H);
    else for(var i=2;i<p.length;i+=2)ctx.lineTo(p[i]*W,p[i+1]*H);
    ctx.stroke();ctx.restore();
  }
  function notCiz(g,s){
    var c=s.not;if(!c)return;
    var ctx=c.getContext('2d'),W=c.width,H=c.height;
    ctx.clearRect(0,0,W,H);
    var L0=notlar(g)[s.n]||[];
    L0.forEach(function(st){cizgi(ctx,st,W,H);});
  }
  function notYaz(g,hemen){
    clearTimeout(CZ.yazT);
    var yaz=function(){metaYaz(g.m).catch(function(){bildir('Not kaydedilemedi. Depolama dolu olabilir.');});};
    if(hemen)yaz();else CZ.yazT=setTimeout(yaz,600);
  }
  function damgaSatir(){
    var d=$('kt-ciz-damga');d.hidden=CZ.arac!=='d';
    if(CZ.arac!=='d'){d.innerHTML='';return;}
    if(!MH[CZ.damga])CZ.damga='unlem';
    d.innerHTML=MH_SIRA.map(function(ad){return '<button type="button" data-dm="'+ad+'" aria-label="'+esc(MH[ad].ad)+'"'+(CZ.damga===ad?' class="sec"':'')+'><canvas width="64" height="64" aria-hidden="true"></canvas></button>';}).join('');
    [].forEach.call(d.querySelectorAll('canvas'),function(cv){var ad=cv.parentNode.getAttribute('data-dm'),x=cv.getContext('2d');if(!x)return;x.scale(64/24,64/24);mhCiz(x,ad,CZ.renk.d);});
  }
  function ucSatir(){
    var d=$('kt-ciz-uc'),a=CZ.arac;
    if(a==='k'){d.hidden=false;d.innerHTML='<button type="button" data-uc="s"'+(AYAR.uc==='s'?' class="sec"':'')+'>Standart</button><button type="button" data-uc="d"'+(AYAR.uc==='d'?' class="sec"':'')+'>Dolma kalem</button>';}
    else if(a==='b'){d.hidden=false;d.innerHTML='<button type="button" data-dl="0"'+(AYAR.dolu?'':' class="sec"')+'>Saydam</button><button type="button" data-dl="1"'+(AYAR.dolu?' class="sec"':'')+'>Tam renk</button>';}
    else{d.hidden=true;d.innerHTML='';}
  }
  function sekilSatir(){
    var d=$('kt-ciz-sk');if(CZ.arac!=='g'||typeof SEKIL==='undefined'){d.hidden=true;d.innerHTML='';return;}
    if(SEKIL.sira.indexOf(AYAR.sekil)<0)AYAR.sekil=SEKIL.sira[0];
    d.hidden=false;
    d.innerHTML=SEKIL.sira.map(function(ad){return '<button type="button" data-sk="'+ad+'" aria-label="'+esc(SEKIL.ad[ad]||ad)+'"'+(AYAR.sekil===ad?' class="sec"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="'+(CZ.renk.g||'#1A237E')+'" d="'+SEKIL.ikon[ad]+'"/></svg></button>';}).join('');
  }
  // kalınlık sürgüsü: ses düzeyi göstergesi gibi soldan sağa kalınlaşan kama; dolu kısım kalem renginde, solda gerçek kalınlık önizlemesi
  var KZ={x0:10,x1:190,cy:16,h0:1.3,h1:9.5};
  function kzYol(xs){var h=function(x){return KZ.h0+(KZ.h1-KZ.h0)*(x-KZ.x0)/(KZ.x1-KZ.x0);};
    return 'M'+KZ.x0+' '+(KZ.cy-KZ.h0)+'L'+xs.toFixed(1)+' '+(KZ.cy-h(xs)).toFixed(2)+'L'+xs.toFixed(1)+' '+(KZ.cy+h(xs)).toFixed(2)+'L'+KZ.x0+' '+(KZ.cy+KZ.h0)+'Z';}
  function kzGuncelle(d){
    var a=CZ.arac,v=kfS(KF[a]),xs=KZ.x0+v*(KZ.x1-KZ.x0),el=d.querySelector('.kz');if(!el)return;
    el.querySelector('.kz-dolu').setAttribute('d',kzYol(Math.max(KZ.x0+.5,xs)));
    var kn=el.querySelector('.kz-tut');kn.setAttribute('cx',xs.toFixed(1));
    el.setAttribute('aria-valuenow',Math.round(v*100));
    // önizleme: sayfada (normal yakınlıkta) çizginin yaklaşık kalınlığı
    var pw=G&&G.sayfalar&&G.sayfalar[0]&&G.sayfalar[0].el?G.sayfalar[0].el.getBoundingClientRect().width:360,on=Math.max(3,Math.min(26,kalinlik(a)*pw));
    var o=d.querySelector('.kz-on i');o.style.width=o.style.height=on.toFixed(1)+'px';
  }
  function kalSatir(){
    var d=$('kt-ciz-kal'),a=CZ.arac;d.hidden=KF[a]===undefined;
    if(d.hidden){d.innerHTML='';return;}
    var renk=CZ.renk[a]||'#fff',ac=a==='f'?.75:1;
    d.innerHTML='<span class="kz-on" aria-hidden="true"><i style="background:'+renk+';opacity:'+ac+'"></i></span>'+
      '<div class="kz" role="slider" tabindex="0" aria-label="Kalınlık" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 200 32" aria-hidden="true">'+
      '<path class="kz-iz" d="'+kzYol(KZ.x1)+'"/><path class="kz-dolu" style="fill:'+renk+';stroke:'+renk+';opacity:'+ac+'"/>'+
      '<circle class="kz-tut" cy="'+KZ.cy+'" r="7.5"/></svg></div>';
    kzGuncelle(d);
    var el=d.querySelector('.kz'),cek=false;
    function ayarla(ev){var r=el.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*200;KF[CZ.arac]=Math.round(sKf((x-KZ.x0)/(KZ.x1-KZ.x0))*1000)/1000;kzGuncelle(d);}
    function kaydet(){try{localStorage.setItem(KF_K,JSON.stringify(KF));}catch(x){}}
    el.addEventListener('pointerdown',function(ev){cek=true;try{el.setPointerCapture(ev.pointerId);}catch(x){}ayarla(ev);ev.preventDefault();});
    el.addEventListener('pointermove',function(ev){if(cek)ayarla(ev);});
    ['pointerup','pointercancel'].forEach(function(t){el.addEventListener(t,function(){if(cek){cek=false;kaydet();}});});
    el.addEventListener('keydown',function(ev){var k=ev.key==='ArrowRight'||ev.key==='ArrowUp'?1:ev.key==='ArrowLeft'||ev.key==='ArrowDown'?-1:0;if(!k)return;ev.preventDefault();
      KF[CZ.arac]=Math.round(sKf(kfS(KF[CZ.arac])+k*.05)*1000)/1000;kzGuncelle(d);kaydet();});
  }
  function renkCiz(){
    var r=$('kt-ciz-renk'),f=$('kt-ciz-fly');damgaSatir();kalSatir();ucSatir();sekilSatir();
    if(CZ.arac==='s'||CZ.arac==='e'){r.innerHTML='';f.hidden=true;return;}
    f.hidden=!CZ.fly;
    r.innerHTML=RENK[CZ.arac].map(function(k){return '<button type="button" data-r="'+k+'" aria-label="Renk" style="background:'+k+'"'+(CZ.renk[CZ.arac]===k?' class="sec"':'')+'></button>';}).join('');
    flyKonum();
  }
  function ipucuYaz(){
    var t={k:'Kalemle yaz',f:'Cümlenin üzerinden geç, düz boyanır',c:'Cümlenin altından çiz, düz çizgi olur',b:'Kapalı bir şekil çiz ya da çizdiğin şeklin içine dokun: içi boyanır',g:'Sürükle: şekil o boyda çizilir · dokun: normal boy',d:'Kalemle sürükle: damga o boyda çizilir · dokun: normal boy',s:'Silmek istediğin çizginin üzerinden geç',e:'Çevresini çizerek seç · çerçeveyi sürükle · köşeden büyüt'}[CZ.arac];
    ipucuGoster(t+(CZ.kalemVar?' · parmakla kaydır':' · iki parmakla kaydır')+(CZ.arac!=='s'&&CZ.arac!=='e'?' · renk/kalınlık için araca dokun':''));
  }
  var ipT=0;
  function ipucuGoster(t){ipucu.textContent=t;ipucu.classList.add('goster');clearTimeout(ipT);ipT=setTimeout(function(){ipucu.classList.remove('goster');},3800);}
  // yan açılır (renk / damga): seçili aracın hizasında, sütunun sağına
  function flyKonum(){
    var f=$('kt-ciz-fly');if(f.hidden)return;
    var b=bar.querySelector('[data-a].sec'),gr=govde.getBoundingClientRect();if(!b)return;
    var br=b.getBoundingClientRect(),h=f.offsetHeight,t=br.top-gr.top+br.height/2-Math.min(h,48)/2-6;
    t=Math.max(8,Math.min(t,gr.height-h-8));f.style.top=Math.round(t)+'px';
  }
  $('kt-ciz-ar').addEventListener('scroll',flyKonum,{passive:true});
  function cizAc(){
    var g=G;if(!g||CZ.acik||(g.m.tur==='pdf'&&!g.sayfalar.length)||(g.m.tur!=='pdf'&&!g.resimS))return;
    CZ.acik=true;CZ.geri=[];CZ.fly=false;gor.classList.add('ciz');bar.hidden=false;acBtn.setAttribute('aria-pressed','true');
    renkCiz();ipucuYaz();
    if(!tamEkranMi())tamEkranIste();
    duzenIste();
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-ciz',function(){cizKapat(false,true);});
  }
  function cizKapat(sessiz,geriden){
    if(!CZ.acik)return;
    secTemizle();CZ.acik=false;if(CZ.ciziyor){cancelAnimationFrame(CZ.ciziyor.raf);canliKaldir(CZ.ciziyor);}CZ.ciziyor=null;CZ.parmak={};gor.classList.remove('ciz');bar.hidden=true;$('kt-ciz-fly').hidden=true;ipucu.classList.remove('goster');duzenIste();acBtn.setAttribute('aria-pressed','false');
    ['cv','cv2'].forEach(function(k){var v=CZ[k];if(v){v.width=0;v.height=0;if(v.parentNode)v.parentNode.removeChild(v);CZ[k]=null;}});
    if(G)notYaz(G,true);
    if(!geriden&&!sessiz&&window.LEX_GERI)window.LEX_GERI.dus('kt-ciz');
  }
  acBtn.addEventListener('click',function(){if(CZ.acik)cizKapat();else cizAc();});
  $('kt-ciz-bitti').addEventListener('click',function(){cizKapat();});
  function cizTik(e){
    var b=e.target.closest('[data-a]');
    if(b){var ayni=CZ.arac===b.getAttribute('data-a');if(!ayni)secTemizle();CZ.fly=ayni?!CZ.fly:true;CZ.arac=b.getAttribute('data-a');[].forEach.call(bar.querySelectorAll('[data-a]'),function(x){x.classList.toggle('sec',x===b);});renkCiz();ipucuYaz();return;}
    var r=e.target.closest('[data-r]');
    if(r){CZ.renk[CZ.arac]=r.getAttribute('data-r');CZ.fly=false;renkCiz();return;}
    var uc=e.target.closest('[data-uc]');
    if(uc){AYAR.uc=uc.getAttribute('data-uc');ayarYaz();ucSatir();return;}
    var dl=e.target.closest('[data-dl]');
    if(dl){AYAR.dolu=+dl.getAttribute('data-dl');ayarYaz();ucSatir();return;}
    var sk=e.target.closest('[data-sk]');
    if(sk){AYAR.sekil=sk.getAttribute('data-sk');ayarYaz();sekilSatir();return;}
    var d=e.target.closest('[data-dm]');
    if(d){CZ.damga=d.getAttribute('data-dm');damgaSatir();}
  }
  bar.addEventListener('click',cizTik);$('kt-ciz-fly').addEventListener('click',cizTik);
  $('kt-ciz-geri').addEventListener('click',function(){
    var g=G;if(!g)return;var x=CZ.geri.pop();if(!x){ipucuGoster('Geri alınacak bir şey yok');return;}
    var L=notlar(g)[x.n]=notlar(g)[x.n]||[];
    secTemizle();
    if(x.tur==='sec')secGeriYukle(L,x.snap);
    else if(x.tur==='ekle'){var i=L.indexOf(x.st);if(i>=0)L.splice(i,1);}else{L.splice(Math.min(x.i,L.length),0,x.st);}
    var s=g.sayfalar[x.n-1];if(s)notCiz(g,s);notYaz(g);
  });
  function sayfaBul(g,x,y){
    for(var i=0;i<g.sayfalar.length;i++){var s=g.sayfalar[i];if(!s.el)continue;var r=s.el.getBoundingClientRect();if(y>=r.top&&y<=r.bottom&&x>=r.left&&x<=r.right)return {s:s,r:r};}
    return null;
  }
  function nokta(b,e){return [Math.round((e.clientX-b.r.left)/b.r.width*1e4)/1e4,Math.round((e.clientY-b.r.top)/b.r.height*1e4)/1e4];}
  function icinde(p,q,en,es){
    var qx=q[0]*en,qy=q[1]*es,ic=false;
    for(var i=0,j=p.length-2;i<p.length;j=i,i+=2){
      var xi=p[i]*en,yi=p[i+1]*es,xj=p[j]*en,yj=p[j+1]*es;
      if((yi>qy)!==(yj>qy)&&qx<(xj-xi)*(qy-yi)/(yj-yi)+xi)ic=!ic;
    }
    return ic;
  }
  // silgi: bir dokunuş noktası için; silinen çizgi varsa true
  function notSil1(g,b,e){
    var q=nokta(b,e),L=notlar(g)[b.s.n]||[],en=b.r.width,es=b.r.height,yar=14;
    for(var i=L.length-1;i>=0;i--){
      var p=L[i].p,ek=Math.max(yar,L[i].w*en/2),vur=L[i].t==='b'&&p.length>=6&&icinde(p,q,en,es);
      if(L[i].t==='g'&&p.length>=4){var kx0=Math.min(p[0],p[2])*en-yar,kx1=Math.max(p[0],p[2])*en+yar,ky0=Math.min(p[1],p[3])*es-yar,ky1=Math.max(p[1],p[3])*es+yar,qx=q[0]*en,qy=q[1]*es;vur=qx>=kx0&&qx<=kx1&&qy>=ky0&&qy<=ky1;p=[];}
      for(var j=0;j<p.length&&!vur;j+=2){
        var dx=(p[j]-q[0])*en,dy=(p[j+1]-q[1])*es;
        var bas=j>=2?[p[j-2],p[j-1]]:null,yakin=dx*dx+dy*dy<=ek*ek;
        if(!yakin&&bas){var ax=bas[0]*en,ay=bas[1]*es,bx=p[j]*en,by=p[j+1]*es,qx=q[0]*en,qy=q[1]*es,vx=bx-ax,vy=by-ay,L2=vx*vx+vy*vy,t=L2?Math.max(0,Math.min(1,((qx-ax)*vx+(qy-ay)*vy)/L2)):0,cx=ax+t*vx-qx,cy=ay+t*vy-qy;yakin=cx*cx+cy*cy<=ek*ek;}
        if(yakin)vur=true;
      }
      if(vur){var st=L.splice(i,1)[0];CZ.geri.push({tur:'sil',n:b.s.n,st:st,i:i});return true;}
    }
    return false;
  }
  function notSil(g,b,evs){
    var d=false;for(var i=0;i<evs.length;i++)if(notSil1(g,b,evs[i]))d=true;
    if(d){notCiz(g,b.s);notYaz(g);}
  }
  // ---------- Seç: kementle seç · çerçeveyi sürükle · köşeden büyüt · kopyala · sil ----------
  // SEC: {s:sayfa, n:sayfa no, L:seçili çizgi nesneleri (sayfa dizisindeki aynı nesneler), bb:[x0,y0,x1,y1] oranlı}
  // Geri alma: her işlem sayfa dizisinin anlık görüntüsünü ({tur:'sec',n,snap}) yığına koyar; geri alınca nesneler yerinde eski hâline döner
  // (böylece önceki 'ekle' girdilerinin nesne göndermeleri bozulmaz).
  var SEC=null,SECOV=null,SEC_PAD=6;
  var SEC_IK={kopya:'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h10.5v10.5H9z"/><path d="M15 9V4.5H4.5V15H9"/></svg>',sil:'<svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.5h5V7"/><path d="M6.5 7l.9 12.5h9.2L17.5 7"/><path d="M10 10.5v6M14 10.5v6"/></svg>'};
  function secOv(){
    if(SECOV)return SECOV;
    var d=document.createElement('div');d.className='kt-sel';d.hidden=true;
    d.innerHTML='<div class="kt-sel-cr"></div><i class="kt-sel-h"></i><i class="kt-sel-h"></i><i class="kt-sel-h"></i><i class="kt-sel-h"></i>'+
      '<div class="kt-sel-pil" role="toolbar" aria-label="Seçim işlemleri"><button type="button" data-sa="kopya">'+SEC_IK.kopya+'<span>Kopyala</span></button><button type="button" data-sa="sil">'+SEC_IK.sil+'<span>Sil</span></button></div>';
    kaydir.parentNode.insertBefore(d,kaydir.nextSibling);
    d.querySelector('.kt-sel-pil').addEventListener('click',function(e){
      var b=e.target.closest('[data-sa]');if(!b||!SEC)return;
      if(b.getAttribute('data-sa')==='kopya')secKopya();else secSil();
    });
    SECOV=d;return d;
  }
  function secTemizle(yenile){
    var s=SEC&&SEC.s;SEC=null;
    if(SECOV)SECOV.hidden=true;
    if(yenile&&s&&G&&s.not)notCiz(G,s);
  }
  function secSnap(L){return {arr:L.slice(),js:L.map(function(x){return JSON.stringify(x);})};}
  function secGeriYukle(L,sn){
    L.length=0;
    sn.arr.forEach(function(o,i){var k,v=JSON.parse(sn.js[i]);for(k in o)delete o[k];for(k in v)o[k]=v[k];L.push(o);});
  }
  // bir çizginin kapladığı alan (oranlı); a = sayfa genişliği / yüksekliği (çizgi kalınlığı genişliğin oranı)
  function secBb(st,a){
    var p=st.p,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,i;
    if(st.t==='d'){x0=x1=p[0];y0=y1=p[1];}
    else if(st.t==='g'&&p.length>=4){x0=Math.min(p[0],p[2]);x1=Math.max(p[0],p[2]);y0=Math.min(p[1],p[3]);y1=Math.max(p[1],p[3]);}
    else for(i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1]);}
    var h=(st.w||0)/2;
    return [x0-h,y0-h*a,x1+h,y1+h*a];
  }
  function secBbBirlesik(list,a){
    var b=[1e9,1e9,-1e9,-1e9];
    list.forEach(function(st){var q=secBb(st,a);b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3]);});
    return b;
  }
  // seçim sınama noktaları (oranlı, düz dizi): damga/şekil → merkez; çizgiler → noktalar + uzun parçalarda ara noktalar
  function secNok(st,en,es){
    var p=st.p,o=[],i;
    if(st.t==='d')return [p[0],p[1]];
    if(st.t==='g'&&p.length>=4)return [(p[0]+p[2])/2,(p[1]+p[3])/2];
    for(i=0;i<p.length;i+=2){
      o.push(p[i],p[i+1]);
      if(i+3<p.length){
        var dx=(p[i+2]-p[i])*en,dy=(p[i+3]-p[i+1])*es,n=Math.floor(Math.sqrt(dx*dx+dy*dy)/24);
        for(var k=1;k<=n;k++)o.push(p[i]+(p[i+2]-p[i])*k/(n+1),p[i+1]+(p[i+3]-p[i+1])*k/(n+1));
      }
    }
    return o;
  }
  function secSec(L,poly,en,es){
    return L.filter(function(st){
      if(!st.p||st.p.length<2)return false;
      var o=secNok(st,en,es),n=o.length/2,ic=0,i;
      for(i=0;i<o.length;i+=2)if(icinde(poly,[o[i],o[i+1]],en,es))ic++;
      var b=secBb(st,en/es),kucuk=Math.hypot((b[2]-b[0])*en,(b[3]-b[1])*es)<14;
      return kucuk?ic>0:ic/n>=.6;
    });
  }
  // çerçeve (tarayıcı pikseli): bb + SEC_PAD
  function secCerceve(){
    var r=SEC.s.el.getBoundingClientRect(),b=SEC.bb;
    return {x0:r.left+b[0]*r.width,y0:r.top+b[1]*r.height,x1:r.left+b[2]*r.width,y1:r.top+b[3]*r.height};
  }
  function secGoster(){
    var o=secOv();
    if(!SEC||!SEC.s.el||!SEC.s.el.isConnected||!CZ.acik){o.hidden=true;if(SEC&&!(SEC.s.el&&SEC.s.el.isConnected))SEC=null;return;}
    var kr=kaydir.getBoundingClientRect(),f=secCerceve(),P=SEC_PAD;
    o.hidden=false;
    o.style.cssText='left:'+kr.left+'px;top:'+kr.top+'px;width:'+kr.width+'px;height:'+kr.height+'px';
    var x0=f.x0-kr.left-P,y0=f.y0-kr.top-P,x1=f.x1-kr.left+P,y1=f.y1-kr.top+P;
    var cr=o.querySelector('.kt-sel-cr');cr.style.cssText='left:'+x0+'px;top:'+y0+'px;width:'+(x1-x0)+'px;height:'+(y1-y0)+'px';
    var hs=o.querySelectorAll('.kt-sel-h'),C=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    for(var i=0;i<4;i++){hs[i].style.left=(C[i][0]-16)+'px';hs[i].style.top=(C[i][1]-16)+'px';}
    var pil=o.querySelector('.kt-sel-pil'),pw=pil.offsetWidth||170,ph=pil.offsetHeight||40;
    var pl=Math.max(4,Math.min(kr.width-pw-4,(x0+x1)/2-pw/2)),pt=y0-ph-10;
    if(pt<4)pt=Math.min(kr.height-ph-4,y1+10);
    pil.style.left=pl+'px';pil.style.top=pt+'px';
  }
  kaydir.addEventListener('scroll',function(){if(SEC)secGoster();},{passive:true});
  function secKur(g,s,list){
    var r=s.el.getBoundingClientRect();
    SEC={s:s,n:s.n,L:list,bb:secBbBirlesik(list,r.width/r.height)};
    secGoster();
  }
  // önizleme: seçili çizgilerin yerine çalışma kopyaları çizilir (kayıt değişmez)
  function secOnizle(g,c,wc){
    var cv=c.s.not;if(!cv||!SEC)return;
    var ctx=cv.getContext('2d'),W=cv.width,H=cv.height,L=notlar(g)[c.s.n]||[];
    ctx.clearRect(0,0,W,H);
    L.forEach(function(st){var i=SEC.L.indexOf(st);cizgi(ctx,i>=0?wc[i]:st,W,H);});
    SEC.bb=secBbBirlesik(wc,c.r.width/c.r.height);
    secGoster();
  }
  function sec4(x){return Math.round(x*1e4)/1e4;}
  // c.mod 'tasi': (a,b)=öteleme · 'buyut': (a,b)=sabit köşe (oranlı), k=ölçek
  function secDonustur(c){
    var r=c.r,mod=c.mod,a,b,k=1,dx=0,dy=0,o0=c.bb0;
    if(mod==='tasi'){
      dx=(c.px-c.ax)/r.width;dy=(c.py-c.ay)/r.height;
      dx=Math.max(.04-o0[2],Math.min(.96-o0[0],dx));dy=Math.max(.04-o0[3],Math.min(.96-o0[1],dy));
    }else{
      // sabit köşe A, tutulan köşe C0 (piksel); yeni ölçek = işaretçinin C0 yönündeki izdüşümü (oran bozulmaz)
      var vx=c.c0[0]-c.A[0],vy=c.c0[1]-c.A[1],ux=c.px-c.A[0],uy=c.py-c.A[1],vv=vx*vx+vy*vy||1;
      k=(ux*vx+uy*vy)/vv;
      var fw=Math.abs(vx),fh=Math.abs(vy),kmin=Math.max(.2,Math.min(1,20/Math.max(1,Math.min(fw,fh))));
      k=Math.max(kmin,Math.min(5,k));
    }
    var ax=(c.A?(c.A[0]-r.left)/r.width:0),ay=(c.A?(c.A[1]-r.top)/r.height:0);
    return {dx:dx,dy:dy,k:k,ax:ax,ay:ay,degisti:mod==='tasi'?(Math.abs(dx*r.width)>.5||Math.abs(dy*r.height)>.5):Math.abs(k-1)>.002,
      wc:c.orig.map(function(js){
        var st=JSON.parse(js),p=st.p,i;
        if(mod==='tasi'){for(i=0;i<p.length;i+=2){p[i]=sec4(p[i]+dx);p[i+1]=sec4(p[i+1]+dy);}}
        else{for(i=0;i<p.length;i+=2){p[i]=sec4(ax+(p[i]-ax)*k);p[i+1]=sec4(ay+(p[i+1]-ay)*k);}st.w=Math.round((st.w||0)*k*1e5)/1e5;}
        return st;
      })};
  }
  function secBasla(g,b,e){
    if(SEC&&SEC.s!==b.s)secTemizle();
    var tip=e.pointerType,r=b.r,c;
    if(SEC){
      var f=secCerceve(),P=SEC_PAD,X0=f.x0-P,Y0=f.y0-P,X1=f.x1+P,Y1=f.y1+P,C=[[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1]],U=[[f.x0,f.y0],[f.x1,f.y0],[f.x1,f.y1],[f.x0,f.y1]],h=-1,dm=24,i;
      for(i=0;i<4;i++){var d=Math.hypot(e.clientX-C[i][0],e.clientY-C[i][1]);if(d<dm){dm=d;h=i;}}
      var temel={id:e.pointerId,s:b.s,r:r,tip:tip,sec:true,raf:0,px:e.clientX,py:e.clientY,ax:e.clientX,ay:e.clientY,bb0:SEC.bb.slice(),orig:SEC.L.map(function(x){return JSON.stringify(x);}),snap:secSnap(notlar(g)[b.s.n]||[])};
      if(h>=0){temel.mod='buyut';temel.A=U[(h+2)%4];temel.c0=U[h];CZ.ciziyor=temel;return;}
      if(e.clientX>=X0&&e.clientX<=X1&&e.clientY>=Y0&&e.clientY<=Y1){temel.mod='tasi';CZ.ciziyor=temel;return;}
      secTemizle();
    }
    c={id:e.pointerId,s:b.s,r:r,tip:tip,sec:true,mod:'kement',raf:0,pts:[[e.clientX,e.clientY]],W:b.s.not.width,H:b.s.not.height};
    CZ.ciziyor=c;
  }
  function secKementCiz(c){
    if(!CZ.cv){CZ.cv=document.createElement('canvas');CZ.cv.className='kt-ust';}
    var ctx=ustKur(CZ.cv,c),kr=kaydir.getBoundingClientRect(),sx=CZ.cv.width/kr.width;
    c.cv=CZ.cv;c.ctx=ctx;
    ctx.setTransform(sx,0,0,sx,-kr.left*sx,-kr.top*sx);
    ctx.beginPath();c.pts.forEach(function(q,i){if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});
    var tr=(getComputedStyle(document.documentElement).getPropertyValue('--m-1e3bd6-rgb')||'46,123,224').trim();   // kement tema renginde
    ctx.closePath();ctx.fillStyle='rgba('+tr+',.10)';ctx.fill();
    ctx.setLineDash([8,6]);ctx.lineWidth=2;ctx.lineJoin='round';ctx.strokeStyle='rgb('+tr+')';ctx.stroke();
  }
  function secHareket(g,c,L){
    var son=L[L.length-1];
    if(c.mod==='kement'){
      L.forEach(function(v){var q=c.pts[c.pts.length-1];if(Math.abs(v.clientX-q[0])+Math.abs(v.clientY-q[1])>=2)c.pts.push([v.clientX,v.clientY]);});
    }else{c.px=son.clientX;c.py=son.clientY;}
    if(c.raf)return;
    c.raf=requestAnimationFrame(function(){
      c.raf=0;if(CZ.ciziyor!==c||!SEC&&c.mod!=='kement')return;
      if(c.mod==='kement')secKementCiz(c);else secOnizle(g,c,secDonustur(c).wc);
    });
  }
  function secBirak(g,c,e){
    var iptal=e.type==='pointercancel';
    if(c.mod==='kement'){
      canliKaldir(c);
      if(iptal||c.pts.length<3){return;}
      var r=c.r,poly=[];c.pts.forEach(function(q){poly.push((q[0]-r.left)/r.width,(q[1]-r.top)/r.height);});
      var xs=c.pts.map(function(q){return q[0];}),ys=c.pts.map(function(q){return q[1];});
      if((Math.max.apply(null,xs)-Math.min.apply(null,xs))<10||(Math.max.apply(null,ys)-Math.min.apply(null,ys))<10)return;
      var sec=secSec(notlar(g)[c.s.n]||[],poly,r.width,r.height);
      if(sec.length)secKur(g,c.s,sec);else secTemizle();
      return;
    }
    if(!SEC){notCiz(g,c.s);return;}
    if(!iptal){c.px=e.clientX;c.py=e.clientY;}
    var d=secDonustur(c);
    if(iptal||!d.degisti){notCiz(g,c.s);if(SEC)SEC.bb=c.bb0;secGoster();return;}
    SEC.L.forEach(function(st,i){var k,v=d.wc[i];for(k in st)delete st[k];for(k in v)st[k]=v[k];});
    CZ.geri.push({tur:'sec',n:c.s.n,snap:c.snap});
    SEC.bb=secBbBirlesik(SEC.L,c.r.width/c.r.height);
    notCiz(g,c.s);notYaz(g);secGoster();
  }
  function secKopya(){
    var g=G;if(!g||!SEC)return;
    var s=SEC.s,r=s.el.getBoundingClientRect(),L=notlar(g)[SEC.n]||(notlar(g)[SEC.n]=[]);
    var sn=secSnap(L),dx=.03,dy=.03*r.width/r.height,b=SEC.bb;
    if(b[2]+dx>.99)dx=-dx;if(b[3]+dy>.99)dy=-dy;
    var yeni=SEC.L.map(function(st){
      var k=JSON.parse(JSON.stringify(st));
      for(var i=0;i<k.p.length;i+=2){k.p[i]=sec4(k.p[i]+dx);k.p[i+1]=sec4(k.p[i+1]+dy);}
      L.push(k);return k;
    });
    CZ.geri.push({tur:'sec',n:SEC.n,snap:sn});
    SEC.L=yeni;SEC.bb=secBbBirlesik(yeni,r.width/r.height);
    notCiz(g,s);notYaz(g);secGoster();
  }
  function secSil(){
    var g=G;if(!g||!SEC)return;
    var s=SEC.s,L=notlar(g)[SEC.n]||[],sn=secSnap(L),sil=SEC.L,n=SEC.n;
    for(var i=L.length-1;i>=0;i--)if(sil.indexOf(L[i])>=0)L.splice(i,1);
    CZ.geri.push({tur:'sec',n:n,snap:sn});
    secTemizle();notCiz(g,s);notYaz(g);
  }
  function kaydirParmak(){
    var ids=Object.keys(CZ.parmak);if(!ids.length)return null;
    var x=0,y=0;ids.forEach(function(k){x+=CZ.parmak[k].x;y+=CZ.parmak[k].y;});return {x:x/ids.length,y:y/ids.length,n:ids.length};
  }
  // uç genişliği: standart = basınca hafif duyarlı; dolma = 45° kesik uç (yöne göre ince-kalın) + basınç
  function ucGen(tip,e,dolma){
    var pr=tip==='pen'&&e.pressure>0?Math.min(1,e.pressure*1.5):.6;
    return dolma?(.75+.5*pr)*.8:(.6+.7*pr);
  }
  function baski(e){var pr=e.pressure>0?e.pressure:.5;pr=Math.min(1,pr*1.5);return .35+1.15*Math.pow(pr,.8);}
  kaydir.addEventListener('contextmenu',function(e){if(CZ.acik)e.preventDefault();});
  kaydir.addEventListener('pointerdown',function(e){
    var g=G;if(!CZ.acik||!g)return;
    if(CZ.fly){CZ.fly=false;$('kt-ciz-fly').hidden=true;}
    var c0=CZ.ciziyor;
    if(e.pointerType==='pen'){
      if(!CZ.kalemVar){CZ.kalemVar=true;ipucuYaz();}
      pnIptal();
      CZ.parmak={};CZ.kay=null; // kalem inince bekleyen avuç/parmak izleri atılır
      if(c0&&c0.id!==e.pointerId){cancelAnimationFrame(c0.raf);CZ.ciziyor=null;canliKaldir(c0);notCiz(g,c0.s);}
    }
    // kalemle yazarken (ve hemen sonrasında) gelen dokunuşlar avuçtur: yok say
    if(e.pointerType==='touch'&&((c0&&c0.tip==='pen')||Date.now()-CZ.penT<350)){if(e.cancelable)e.preventDefault();return;}
    var parmakla=e.pointerType==='touch'&&(CZ.kalemVar||Object.keys(CZ.parmak).length>0);
    if(e.pointerType==='touch'){CZ.parmak[e.pointerId]={x:e.clientX,y:e.clientY};}
    if(parmakla||(e.pointerType==='touch'&&Object.keys(CZ.parmak).length>1)){
      if(CZ.ciziyor&&CZ.ciziyor.id!==e.pointerId){var cs=CZ.ciziyor;CZ.ciziyor=null;cancelAnimationFrame(cs.raf);canliKaldir(cs);notCiz(g,cs.s);}
      CZ.kay=kaydirParmak();return;
    }
    var b=sayfaBul(g,e.clientX,e.clientY);if(!b||!b.s.not)return;
    e.preventDefault();try{kaydir.setPointerCapture(e.pointerId);}catch(x){}
    var t=CZ.arac,tip=e.pointerType;
    if(tip==='pen')CZ.penT=Date.now();
    if(t==='s'){CZ.ciziyor={id:e.pointerId,s:b.s,r:b.r,silgi:true,tip:tip};notSil(g,b,[e]);return;}
    if(t==='e'){secBasla(g,b,e);return;}
    var q=nokta(b,e),st={t:t,r:CZ.renk[t],w:kalinlik(t),p:q.slice()};
    if(t==='d')st.d=CZ.damga;
    if(t==='g')st.g=AYAR.sekil;
    if(t==='b')st.o=AYAR.dolu;
    var dolma=t==='k'&&AYAR.uc==='d';if(dolma)st.u='d';
    var pen=t==='k'&&(tip==='pen'||dolma),qs=pen?ucGen(tip,e,dolma):1;
    if(pen)st.q=[Math.round(qs*100)/100];
    CZ.ciziyor={id:e.pointerId,s:b.s,r:b.r,st:st,tip:tip,pen:pen,qs:qs,di:1,raf:0,ax:e.clientX,ay:e.clientY,boy:false};
    canliKur(CZ.ciziyor);
  });

  // canlı katman: sayfa boyutunda değil, yalnız görünen alan boyutunda (zumda bile küçük kalır → hızlı)
  function ustKur(cv,c){
    var kr=kaydir.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    var pw=Math.max(1,Math.round(kr.width*dpr)),ph=Math.max(1,Math.round(kr.height*dpr));
    if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
    cv.style.cssText='position:fixed;left:'+kr.left+'px;top:'+kr.top+'px;width:'+kr.width+'px;height:'+kr.height+'px;pointer-events:none;z-index:2';
    if(cv.parentNode!==kaydir.parentNode||cv.previousSibling!==kaydir)kaydir.parentNode.insertBefore(cv,kaydir.nextSibling);
    var ctx=cv.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.setLineDash([]);   // kement kesikli çizgisi canlı kaleme bulaşmasın
    ctx.clearRect(0,0,pw,ph);
    // sayfa tuvali koordinatları (0..W) → görünen alan pikseli: mevcut çizim kodu değişmeden çalışır
    var sx=pw/kr.width,k=c.r.width*sx/c.W;
    ctx.setTransform(k,0,0,k,(c.r.left-kr.left)*sx,(c.r.top-kr.top)*sx);
    return ctx;
  }
  // Ink API: kalemin ucunu tarayıcı yerine işletim sistemi çizer (destek yoksa hiçbir şey yapmaz)
  function inkHazirla(el){
    if(CZ.inkEl===el)return;
    CZ.inkEl=el;CZ.ink=null;
    try{
      if(!navigator.ink||!navigator.ink.requestPresenter)return;
      navigator.ink.requestPresenter({presentationArea:el}).then(function(pr){if(CZ.inkEl===el)CZ.ink=pr;}).catch(function(){});
    }catch(x){}
  }
  function inkIz(c,e){
    var pr=CZ.ink;if(!pr||!c.pen||CZ.inkEl!==c.cv2)return false;
    try{pr.updateInkTrailStartPoint(e,{color:c.st.r,diameter:Math.max(1,c.st.w*c.r.width*c.qs)});return true;}catch(x){return false;}
  }
  function temizle(ctx){if(!ctx)return;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();}
  function canliKur(c){
    var s=c.s;c.W=s.not.width;c.H=s.not.height;
    if(!CZ.cv){CZ.cv=document.createElement('canvas');CZ.cv.className='kt-ust';}
    var ctx=ustKur(CZ.cv,c);c.cv=CZ.cv;c.ctx=ctx;var W=c.W,H=c.H;
    if(c.st.t==='k'){ // kuyruk katmanı: çizginin ucu + kalemin tahmini yönü, her harekette silinip yeniden çizilir
      if(!CZ.cv2){CZ.cv2=document.createElement('canvas');CZ.cv2.className='kt-ust';}
      c.ctx2=ustKur(CZ.cv2,c);c.cv2=CZ.cv2;c.kb=null;c.pr=null;
      if(c.pen)inkHazirla(CZ.cv2);
    }
    ctx.lineCap=c.st.t==='f'?'butt':'round';ctx.lineJoin='round';ctx.strokeStyle=c.st.r;ctx.fillStyle=c.st.r;ctx.lineWidth=Math.max(1,c.st.w*W);
    if(c.st.t==='k'){var p=c.st.p;ctx.lineWidth=Math.max(1,c.st.w*W*c.qs);ctx.beginPath();ctx.moveTo(p[0]*W,p[1]*H);ctx.lineTo(p[0]*W+.1,p[1]*H);ctx.stroke();}
    else if(c.st.t==='d')canliCiz(c);
  }
  function canliKaldir(c){if(c&&c.cv){temizle(c.ctx);c.cv=null;c.ctx=null;}if(c&&c.cv2){temizle(c.ctx2);c.cv2=null;c.ctx2=null;}}
  function plan(c){if(c.raf)return;c.raf=requestAnimationFrame(function(){c.raf=0;canliCiz(c);});}
  // rAF başına bir kez: yalnız yeni parçalar çizilir
  function canliCiz(c){
    var ctx=c.ctx;if(!ctx)return;
    var st=c.st,t=st.t,p=st.p,W=c.W,H=c.H;
    if(c.duz){temizle(ctx);if(c.ctx2){temizle(c.ctx2);c.kb=null;}cizgi(ctx,st,W,H,true);return;}
    if(t==='d'||t==='c'||t==='f'||t==='g'){temizle(ctx);ctx.lineCap=t==='f'?'butt':'round';ctx.lineJoin='round';ctx.strokeStyle=st.r;ctx.fillStyle=st.r;cizgi(ctx,st,W,H,true);return;}
    var n=p.length/2;
    ctx.lineWidth=Math.max(1,st.w*W);
    while(c.di<=n-2){parca(ctx,p,st.q,c.di,W,H,st.w);c.di++;}
    if(c.ctx2)kuyruk(c);
  }
  // kalıcı eğri son iki noktanın ortasında biter; ucu gerçek son noktaya ve tahmini yöne kadar uzat (gecikme hissi gider)
  function kuyruk(c){
    var x=c.ctx2,p=c.st.p,n=p.length/2,W=c.W,H=c.H;
    if(c.kb){x.clearRect(c.kb[0],c.kb[1],c.kb[2],c.kb[3]);c.kb=null;}
    if(n<2)return;
    var w=Math.max(1,c.st.w*W*(c.pen?c.qs:1)),ax=(p[2*n-4]+p[2*n-2])/2*W,ay=(p[2*n-3]+p[2*n-1])/2*H;
    var xs=[ax],ys=[ay];
    x.lineCap='round';x.lineJoin='round';x.strokeStyle=c.st.r;x.lineWidth=w;
    x.beginPath();x.moveTo(ax,ay);
    var lx=p[2*n-2]*W,ly=p[2*n-1]*H;x.lineTo(lx,ly);xs.push(lx);ys.push(ly);
    var P=c.pr||[];for(var i=0;i<P.length;i++){var qx=P[i][0]*W,qy=P[i][1]*H;x.lineTo(qx,qy);xs.push(qx);ys.push(qy);}
    x.stroke();
    var x0=Math.min.apply(null,xs)-w-2,y0=Math.min.apply(null,ys)-w-2,x1=Math.max.apply(null,xs)+w+2,y1=Math.max.apply(null,ys)+w+2;
    c.kb=[x0,y0,x1-x0,y1-y0];
  }
  function ekleNokta(c,ev){
    var r=c.r,p=c.st.p,x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
    var lx=p[p.length-2],ly=p[p.length-1];
    if(Math.abs((x-lx)*r.width)+Math.abs((y-ly)*r.height)<0.5)return false;
    p.push(Math.round(x*1e4)/1e4,Math.round(y*1e4)/1e4);
    if(c.pen){
      var pr=c.tip==='pen'&&ev.pressure>0?Math.min(1,ev.pressure*1.5):.6,hedef;
      if(c.st.u==='d'){var a=Math.atan2((y-ly)*r.height,(x-lx)*r.width);hedef=(.3+1.15*Math.abs(Math.sin(a+Math.PI/4)))*(.75+.5*pr);}
      else hedef=.6+.7*pr;
      c.qs=c.qs*(c.st.u==='d'?.6:.45)+hedef*(c.st.u==='d'?.4:.55);c.st.q.push(Math.round(c.qs*100)/100);
    }
    return true;
  }
  // v282: kalemle çizerken uç bir an (≈0,5 sn) durursa ve çizgi kabaca düzse, cetvelle çekilmiş düz çizgiye dönüşür;
  // kalem kalkana kadar ucu oynatarak boy/yön ayarlanır (yataya, dikeye ve 45°'ye yakınken oraya yapışır)
  function duzUc(c,q){
    var r=c.r,A=[c.st.p[0],c.st.p[1]],dx=(q[0]-A[0])*r.width,dy=(q[1]-A[1])*r.height,L=Math.sqrt(dx*dx+dy*dy);
    if(L>0){var an=Math.atan2(dy,dx),st=Math.PI/4,yk=Math.round(an/st)*st;if(Math.abs(an-yk)<.07){dx=Math.cos(yk)*L;dy=Math.sin(yk)*L;}}
    c.st.p=[A[0],A[1],Math.round((A[0]+dx/r.width)*1e4)/1e4,Math.round((A[1]+dy/r.height)*1e4)/1e4];
  }
  function duzDene(c){
    if(CZ.ciziyor!==c||c.duz||c.st.t!=='k')return;
    var p=c.st.p,n=p.length/2,r=c.r;if(n<4)return;
    var ax=p[0]*r.width,ay=p[1]*r.height,zx=p[p.length-2]*r.width,zy=p[p.length-1]*r.height,vx=zx-ax,vy=zy-ay,L=Math.sqrt(vx*vx+vy*vy);
    if(L<40)return;
    var md=0,yl=0,px=ax,py=ay;
    for(var i=2;i<p.length;i+=2){var x=p[i]*r.width,y=p[i+1]*r.height;md=Math.max(md,Math.abs((x-ax)*vy-(y-ay)*vx)/L);yl+=Math.sqrt((x-px)*(x-px)+(y-py)*(y-py));px=x;py=y;}
    if(md>Math.max(6,L*.06)||yl>L*1.2)return;
    c.duz=true;c.ink=null;c.pr=[];
    if(c.st.q&&c.st.q.length){var t=0;c.st.q.forEach(function(v){t+=v;});c.st.w=Math.round(c.st.w*(t/c.st.q.length)*1e5)/1e5;delete c.st.q;}
    delete c.st.u;
    duzUc(c,[p[p.length-2],p[p.length-1]]);
    try{if(navigator.vibrate)navigator.vibrate(12);}catch(x){}
    canliCiz(c);
  }
  function duzIzle(c,ev){
    var d=c.dA?Math.abs(ev.clientX-c.dA[0])+Math.abs(ev.clientY-c.dA[1]):99;
    if(d>4){c.dA=[ev.clientX,ev.clientY];clearTimeout(c.dT);c.dT=setTimeout(function(){duzDene(c);},550);}
  }
  function hareket(e){
    var g=G,c=CZ.ciziyor;if(!g||!c||c.id!==e.pointerId)return;
    if(e.cancelable)e.preventDefault();
    var L=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];if(!L.length)L=[e];
    if(c.tip==='pen')CZ.penT=Date.now();
    if(c.silgi){notSil(g,{s:c.s,r:c.r},L);return;}
    if(c.sec){secHareket(g,c,L);return;}
    var r=c.r,t=c.st.t,p=c.st.p,son=L[L.length-1];
    if(t==='g'){
      var gx=son.clientX-c.ax,gy=son.clientY-c.ay;
      if(!c.boy&&Math.max(Math.abs(gx),Math.abs(gy))<8)return;
      c.boy=true;
      if(SEKIL.oran&&SEKIL.oran[c.st.g]){var o=SEKIL.oran[c.st.g],m2=Math.max(Math.abs(gx),Math.abs(gy)/o);gx=(gx<0?-1:1)*m2;gy=(gy<0?-1:1)*m2*o;}
      else if(SEKIL.kareMi&&SEKIL.kareMi[c.st.g]){var m=Math.max(Math.abs(gx),Math.abs(gy));gx=(gx<0?-1:1)*m;gy=(gy<0?-1:1)*m;}
      c.st.p=[Math.round((c.ax-r.left)/r.width*1e4)/1e4,Math.round((c.ay-r.top)/r.height*1e4)/1e4,Math.round((c.ax+gx-r.left)/r.width*1e4)/1e4,Math.round((c.ay+gy-r.top)/r.height*1e4)/1e4];
      canliCiz(c);return;
    }
    if(t==='d'){
      // damga: çapa köşesi + sürükleme = o boyda kare (her yöne); kısa dokunuş = varsayılan boy
      var ddx=son.clientX-c.ax,ddy=son.clientY-c.ay,big=Math.max(Math.abs(ddx),Math.abs(ddy));
      if(!c.boy&&big<8)return;
      c.boy=true;
      var sz=Math.max(.05*r.width,Math.min(.6*r.width,big)),sx=ddx<0?-1:1,sy=ddy<0?-1:1;
      c.st.w=Math.round(sz/r.width*1e4)/1e4;
      c.st.p=[Math.round((c.ax+sx*sz/2-r.left)/r.width*1e4)/1e4,Math.round((c.ay+sy*sz/2-r.top)/r.height*1e4)/1e4];
      canliCiz(c);return;
    }
    if(t==='c'||t==='f'){
      var q=[(son.clientX-r.left)/r.width,(son.clientY-r.top)/r.height];
      var dx=(q[0]-p[0])*r.width,dy=(q[1]-p[1])*r.height;
      c.st.p=[p[0],p[1],Math.round(q[0]*1e4)/1e4,Math.abs(dy)<Math.max(10,Math.abs(dx)*.12)?p[1]:Math.round(q[1]*1e4)/1e4];
      canliCiz(c);return;
    }
    if(t==='k'&&c.duz){duzUc(c,[(son.clientX-r.left)/r.width,(son.clientY-r.top)/r.height]);canliCiz(c);return;}
    var yeni=false;for(var i=0;i<L.length;i++)if(ekleNokta(c,L[i]))yeni=true;
    if(t==='k')duzIzle(c,son);
    if(c.ctx2){
      var PE=c.ink?[]:(e.getPredictedEvents&&e.getPredictedEvents())||[];
      c.pr=PE.slice(0,3).map(function(v){return [(v.clientX-r.left)/r.width,(v.clientY-r.top)/r.height];});
      yeni=true;
    }
    if(yeni)canliCiz(c);
    if(c.ctx2)c.ink=inkIz(c,e);
  }
  ['pointermove','pointerover','pointerenter'].forEach(function(n){kaydir.addEventListener(n,function(e){if(e.pointerType==='pen')CZ.penT=Date.now();});});   // kalem havadayken de izle (avuç reddi)
  kaydir.addEventListener('pointermove',function(e){
    var g=G;if(!CZ.acik||!g)return;
    if(e.pointerType==='touch'&&CZ.parmak[e.pointerId]){
      CZ.parmak[e.pointerId]={x:e.clientX,y:e.clientY};
      if(!CZ.ciziyor||CZ.ciziyor.id!==e.pointerId){
        var k=kaydirParmak();if(!PN&&CZ.kay&&k&&k.n===CZ.kay.n){kaydir.scrollLeft-=k.x-CZ.kay.x;kaydir.scrollTop-=k.y-CZ.kay.y;}
        CZ.kay=k;return;
      }
    }
    hareket(e);
  });
  function birak(e){
    var g=G;
    if(CZ.parmak[e.pointerId]){delete CZ.parmak[e.pointerId];CZ.kay=kaydirParmak();}
    var c=CZ.ciziyor;if(!c||c.id!==e.pointerId||!g)return;
    CZ.ciziyor=null;cancelAnimationFrame(c.raf);c.raf=0;
    if(c.tip==='pen')CZ.penT=Date.now();
    if(c.silgi)return;
    if(c.sec){secBirak(g,c,e);return;}
    clearTimeout(c.dT);
    var st=c.st,t=st.t,iptal=e.type==='pointercancel';
    if(iptal&&!(t==='k'&&st.p.length>=4)){canliKaldir(c);return;}
    if(!iptal&&(t==='k'||t==='b')){if(c.duz)duzUc(c,[(e.clientX-c.r.left)/c.r.width,(e.clientY-c.r.top)/c.r.height]);else ekleNokta(c,e);}
    if(t==='b'){
      var xs=[],ys=[];for(var i=0;i<st.p.length;i+=2){xs.push(st.p[i]);ys.push(st.p[i+1]);}
      var gen=(Math.max.apply(null,xs)-Math.min.apply(null,xs))*c.r.width,yuk=(Math.max.apply(null,ys)-Math.min.apply(null,ys))*c.r.height;
      if(st.p.length<6||gen<12||yuk<12){canliKaldir(c);if(!iptal)boyaDokun(g,c,st);return;}
    }
    if(t==='g'){
      if(iptal){canliKaldir(c);return;}
      if(!c.boy){var hw=.09,hh=hw*c.r.width/c.r.height,cx=st.p[0],cy=st.p[1];st.p=[Math.round((cx-hw)*1e4)/1e4,Math.round((cy-hh)*1e4)/1e4,Math.round((cx+hw)*1e4)/1e4,Math.round((cy+hh)*1e4)/1e4];}
    }
    var L=notlar(g)[c.s.n]=notlar(g)[c.s.n]||[];
    L.push(st);CZ.geri.push({tur:'ekle',n:c.s.n,st:st});
    // aynı karede: kalıcı tuvale yalnız bu çizgi, canlı tuval temizlenir (titreme/sıçrama yok)
    var nc=c.s.not;
    if(nc&&nc.width===c.W&&nc.height===c.H)cizgi(nc.getContext('2d'),st,nc.width,nc.height);else notCiz(g,c.s);
    canliKaldir(c);notYaz(g);
  }
  // boya: kapalı bir çizginin / şeklin içine dokununca o şeklin içini doldur
  function kapali(st,en,es){
    if(st.t==='g'&&st.p.length>=4&&typeof SEKIL!=='undefined'){
      var k=SEKIL.kontur(st.g,st.p[0]*en,st.p[1]*es,st.p[2]*en,st.p[3]*es)||[];
      return k.map(function(v,i){return Math.round(v/(i%2?es:en)*1e4)/1e4;});
    }
    if(st.t!=='k'&&st.t!=='b')return null;
    var p=st.p;if(!p||p.length<12)return null;
    var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(var i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]*en);x1=Math.max(x1,p[i]*en);y0=Math.min(y0,p[i+1]*es);y1=Math.max(y1,p[i+1]*es);}
    var cap=Math.hypot(x1-x0,y1-y0);if(cap<16)return null;
    // uçlar birbirine yakınsa kapalı say (çizginin sonu başına değmese de)
    var dx=(p[0]-p[p.length-2])*en,dy=(p[1]-p[p.length-1])*es;
    return Math.hypot(dx,dy)<=Math.max(24,cap*.2)?p.slice():null;
  }
  function alan(p,en,es){var a=0;for(var i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=(p[j]*en)*(p[i+1]*es)-(p[i]*en)*(p[j+1]*es);return Math.abs(a/2);}
  function boyaDokun(g,c,st){
    var L=notlar(g)[c.s.n]||[],en=c.r.width,es=c.r.height,q=[st.p[0],st.p[1]],bul=-1,poly=null,enk=1e18;
    for(var i=0;i<L.length;i++){
      if(L[i].t==='b'&&L[i].y)continue;
      var k=kapali(L[i],en,es);if(!k||k.length<6||!icinde(k,q,en,es))continue;
      var a=alan(k,en,es);if(a<enk){enk=a;bul=i;poly=k;}
    }
    if(bul<0){ipucuGoster('Önce kalemle kapalı bir şekil çiz, sonra içine dokun');return;}
    var yeni={t:'b',r:st.r,w:st.w,p:poly,o:AYAR.dolu,y:1};
    // dolgu, şeklin çizgisinin altına girer: çizgi üstte kalır
    L.splice(bul,0,yeni);notlar(g)[c.s.n]=L;CZ.geri.push({tur:'ekle',n:c.s.n,st:yeni});
    notCiz(g,c.s);notYaz(g);
  }
  kaydir.addEventListener('pointerup',birak);
  kaydir.addEventListener('pointercancel',birak);


  // ---------- PDF'teki kanun atıfları: "TBK m. 49" -> dokun, madde açılsın ----------
  var KAN_AD=[['2709',['Anayasa','ANAYASA','AY','Any.']],['4721',['TMK','MK']],['6098',['TBK']],['6102',['TTK']],['5237',['TCK']],['5271',['CMK']],['6100',['HMK']],['2004',['İİK','IIK']],['2577',['İYUK','IYUK']],['4857',['İşK','İş K.','İş Kanunu']],['7201',['TebK','Teb. K.','Tebligat Kanunu']],['1136',['AvK','Av. K.','Avukatlık Kanunu']],['5718',['MÖHUK','MOHUK']],['5326',['KabK','Kab. K.','Kabahatler Kanunu']],['2918',['KTK','KarTK']],['5275',['İnfaz Kanunu','İnfazK','CGTİK','CGTİHK']],['213',['VUK','Vergi Usul Kanunu']],['657',['DMK','Devlet Memurları Kanunu']],['6698',['KVKK','KVK Kanunu']],['6502',['TKHK','Tüketici Kanunu']],['5510',['SSGSSK']],['7036',['İş Mahkemeleri Kanunu','İMK']],['6325',['HUAK','Arabuluculuk Kanunu']],['2942',['KamK','Kamulaştırma Kanunu']],['7545',['Siber Güvenlik Kanunu','SiberGK']]];
  var KAN_HARITA={},KAN_NO={},adlar=[];
  KAN_AD.forEach(function(x){KAN_NO[x[0]]=1;x[1].forEach(function(a){KAN_HARITA[a]=x[0];adlar.push(a);});});
  adlar.sort(function(a,b){return b.length-a.length;});
  function rx(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
  var HARF='A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû';
  var MAD='(?:maddesi(?:nin|nde|ne)?|madde|mad\\.|md\\.|md|m\\.)';
  var NUM='(\\d{1,4})(?:\\s*\\/\\s*(?:\\d{1,2}|[a-zçğıöşü]))?(?![\\d])';
  var RE_K=new RegExp('(?<!['+HARF+'])('+adlar.map(rx).join('|')+')(?!['+HARF+'])(?:[\'’][a-zçğıöşü]{1,6})?[\\s,.]*(?:'+MAD+'\\s*)?'+NUM,'g');
  var RE_S=new RegExp('(?<!\\d)(\\d{4})\\s*(?:sayılı|s\\.)\\s*(?:[^\\d]{0,60}?)(?:Kanun|K\\.)\\S{0,6}\\s*(?:'+MAD+'\\s*)?'+NUM,'g');
  var RE_UC=new RegExp('(?:(?<!['+HARF+'])('+adlar.map(rx).join('|')+')(?:[\'’][a-zçğıöşü]{1,6})?[\\s,.]*)?(?<!['+HARF+'])(?:madde|md\\.?|m\\.)\\s*$');
  var RE_D=new RegExp('(?<!['+HARF+'])(?:madde|md\\.|m\\.)\\s*'+NUM,'g');
  // satır sonu/başı bölünmüş atıflar (metin katmanı + OCR ortak). UE: satır sonu "KANUN" (m. yok), SU: "6098 sayılı ... Kanun [m.]", BAS: satır başı "[(] [m.] 36"
  var RE_UE=new RegExp('(?<!['+HARF+'])('+adlar.map(rx).join('|')+')(?:[\'’][a-zçğıöşü]{1,6})?[\\s,.]*$');
  var RE_SU=new RegExp('(?<!\\d)(\\d{4})\\s*(?:sayılı|s\\.)\\s*(?:[^\\d]{0,60}?)(?:Kanun|K\\.)\\S{0,6}\\s*(?:('+MAD+')\\s*)?$');
  var RE_BAS=new RegExp('^[\\s(\\[]*(?:('+MAD+')\\s*)?'+NUM);
  function caprazAtif(t1,t2,vars){
    var bas=RE_BAS.exec(t2);if(!bas)return null;
    var uc=RE_UC.exec(t1),su=RE_SU.exec(t1),ue,kn,v=0,u0,gerek=0; // gerek: satır başında "m." şart
    if(su&&!KAN_NO[su[1]])su=null;
    if(uc&&!uc[1]&&su)uc=null; // "6098 sayılı Kanun m.": kanun adı belli
    if(uc){
      if(bas[1])return null; // "m." + "m. 12": çift madde sözcüğü
      kn=uc[1]?KAN_HARITA[uc[1]]:vars;v=uc[1]?0:1;
      u0=uc.index;var q=t1.slice(u0).search(/[A-Za-zÇĞİÖŞÜçğıöşü]/);u0+=q<0?0:q;
    }else if(su){
      kn=su[1];u0=su.index;
      if(su[2]){if(bas[1])return null;}else gerek=1;
    }else if((ue=RE_UE.exec(t1))){kn=KAN_HARITA[ue[1]];u0=ue.index;gerek=1;}
    else return null;
    if(gerek&&!bas[1])return null; // "TBK" + alt satırda çıplak sayı: atıf sayma
    var n=parseInt(bas[2],10);if(!(n>0)||n>1600||KAN_NO[bas[2]])return null;
    var b0=bas[1]?bas[0].indexOf(bas[1]):bas[0].indexOf(bas[2]);
    if(b0<0)b0=0;
    return {no:kn,v:v,u0:u0,b0:b0,b1:bas[0].length,n:String(n),yalin:(v&&!vars)?1:0};
  }
  var DERS_K=[['infaz','5275'],['siber','7545'],['vergi','213'],['tüketici','6502'],['kişisel veri','6698'],['sosyal güvenlik','5510'],['arabulucu','6325'],['kamulaştırma','2942'],['muhakeme','5271'],['cmk','5271'],['ceza','5237'],['medeni usul','6100'],['hmk','6100'],['usul','6100'],['borç','6098'],['icra','2004'],['iflas','2004'],['idari yarg','2577'],['iş hukuk','4857'],['ticaret','6102'],['şirket','6102'],['kıymetli','6102'],['eşya','4721'],['medeni','4721'],['aile','4721'],['miras','4721'],['kişiler','4721'],['anayasa','2709'],['möhuk','5718'],['özel hukuk','5718'],['kabahat','5326']];
  function dersKanun(d){d=String(d||'').toLocaleLowerCase('tr');for(var i=0;i<DERS_K.length;i++)if(d.indexOf(DERS_K[i][0])>=0)return DERS_K[i][1];return '';}
  var OLC=null;
  function olc(t){if(!OLC){OLC=document.createElement('canvas').getContext('2d');OLC.font='100px Arial, Helvetica, sans-serif';}return OLC.measureText(t).width;}
  function satirlar(items,vt){
    var L=[];
    items.forEach(function(it){
      if(!it.str)return;var t=it.transform;
      var m=[vt[0]*t[0]+vt[2]*t[1],vt[1]*t[0]+vt[3]*t[1],vt[0]*t[2]+vt[2]*t[3],vt[1]*t[2]+vt[3]*t[3],vt[0]*t[4]+vt[2]*t[5]+vt[4],vt[1]*t[4]+vt[3]*t[5]+vt[5]];
      var fh=Math.hypot(m[2],m[3]);if(!fh||Math.abs(m[1])>fh*.05)return;
      var sx=Math.hypot(m[0],m[1])/fh||1;
      L.push({s:it.str,x:m[4],y:m[5],h:fh,w:(it.width||0)*sx*(Math.abs(vt[0])||Math.abs(vt[1])||1)});
    });
    L.sort(function(a,b){return Math.abs(a.y-b.y)<Math.min(a.h,b.h)*.5?a.x-b.x:a.y-b.y;});
    var out=[],cur=null;
    L.forEach(function(it){
      if(!cur||Math.abs(it.y-cur.y)>=Math.min(it.h,cur.h)*.5||it.x<cur.son-cur.h){cur={t:'',x1:[],x2:[],y:it.y,h:it.h,son:it.x};out.push(cur);}
      if(cur.t&&it.x-cur.son>it.h*.12&&!/\s$/.test(cur.t)&&!/^\s/.test(it.s)){cur.t+=' ';cur.x1.push(cur.son);cur.x2.push(it.x);}
      var n=it.s.length,top=olc(it.s)||n,once=0;
      for(var i=0;i<n;i++){var son=olc(it.s.slice(0,i+1));cur.t+=it.s[i];cur.x1.push(it.x+it.w*once/top);cur.x2.push(it.x+it.w*son/top);once=son;}
      cur.son=it.x+it.w;cur.h=Math.max(cur.h,it.h);
    });
    return out;
  }
  function atifBul(page,vars){
    var vp=page.getViewport({scale:1});
    return page.getTextContent().then(function(tc){
      var harf=0;tc.items.forEach(function(it){harf+=(it.str||'').replace(/\s/g,'').length;});
      var S=satirlar(tc.items,vp.transform);
      S.forEach(function(sa){sa.ust=sa.y-sa.h*.92;sa.yuk=sa.h*1.18;});
      var L=atifSatir(S,vars,vp.width,vp.height);L.taranmis=harf<25;return L;
    });
  }
  function atifSatir(S,vars,VW,VH){
      var bulunan=[],yalin=0;
      // satır sonunda "İİK m." / "TBK" / "(m." / "6098 sayılı Kanun m.", alt satır başında "36" / "m. 49": iki parça da aynı maddeye gider
      for(var si=0;si+1<S.length;si++){
        var a1=S[si],a2=S[si+1],cx=caprazAtif(a1.t,a2.t,vars);
        if(!cx)continue;
        if(cx.yalin)yalin++;
        var o1={x:a1.x1[cx.u0]/VW,y:a1.ust/VH,w:(a1.x2[a1.t.length-1]-a1.x1[cx.u0])/VW,h:a1.yuk/VH,no:cx.no,n:cx.n};
        var o2={x:a2.x1[cx.b0]/VW,y:a2.ust/VH,w:(a2.x2[cx.b1-1]-a2.x1[cx.b0])/VW,h:a2.yuk/VH,no:cx.no,n:cx.n};
        if(cx.v){o1.v=o2.v=1;}
        if(o1.w>0)bulunan.push(o1);if(o2.w>0)bulunan.push(o2);
        (a2.dolu||(a2.dolu=[])).push([cx.b0,cx.b1]);
      }
      S.forEach(function(sa){
        var dolu=sa.dolu?sa.dolu.slice():[];
        function ekle(a,b,no,n,v){
          for(var i=0;i<dolu.length;i++)if(a<dolu[i][1]&&b>dolu[i][0])return;
          var na=parseInt(n,10);if(!(na>0)||na>1600||KAN_NO[n])return;
          dolu.push([a,b]);
          var x1=sa.x1[a],x2=sa.x2[b-1];
          var o={x:x1/VW,y:sa.ust/VH,w:(x2-x1)/VW,h:sa.yuk/VH,no:no,n:String(na)};if(v)o.v=1;bulunan.push(o);
        }
        var m;RE_K.lastIndex=0;
        while((m=RE_K.exec(sa.t)))ekle(m.index,m.index+m[0].length,KAN_HARITA[m[1]],m[2]);
        RE_S.lastIndex=0;
        while((m=RE_S.exec(sa.t)))if(KAN_NO[m[1]])ekle(m.index,m.index+m[0].length,m[1],m[2]);
        RE_D.lastIndex=0;while((m=RE_D.exec(sa.t))){if(!vars)yalin++;ekle(m.index,m.index+m[0].length,vars,m[1],1);}
      });
      bulunan.yalin=yalin;bulunan.metin=S.map(function(sa){return sa.t;}).join(' ').slice(0,6000);
      return bulunan;
  }
  var ATIF_IP='lex-atif-ipucu';
  async function atifKatman(g,s){
    try{
      if(!g.atif[s.n]){
        var page=await g.pdf.getPage(s.n);
        var A=await atifBul(page,varsK(g));
        if(A.taranmis){
          var oc=g.m.ocr&&g.m.ocr[s.n];
          if(oc){A=oc.slice();A.taranmis=true;A.okundu=true;}
          else{g.taranmis=true;ocrDugme(g);}
        }
        g.atif[s.n]=A;
        try{if(window.LEX_MV_ONCELIK){var kn={},kl=[],vk0=varsK(g);if(vk0)kn[vk0]=1;A.forEach(function(a){if(a.no)kn[a.no]=1;});for(var x in kn)kl.push(x);if(kl.length)LEX_MV_ONCELIK(kl);}}catch(e){}
        if(A.yalin&&!varsK(g))knSor(g,A.metin);
      }
      if(g.kapali||!s.canvas||!s.el)return;
      var L=g.atif[s.n];
      if(L.taranmis&&!L.okundu&&g.ocrAcik)ocrSira(g,s.n);
      if(!L.length)return;
      var k=s.atk;if(!k){k=document.createElement('div');k.className='kt-atk';s.atk=k;}
      var vk=varsK(g);
      k.innerHTML=L.map(function(a,i){if(a.v&&!vk)return '';return '<button type="button" class="kt-atif" data-i="'+i+'" style="left:'+(a.x*100).toFixed(3)+'%;top:'+(a.y*100).toFixed(3)+'%;width:'+(a.w*100).toFixed(3)+'%;height:'+(a.h*100).toFixed(3)+'%" aria-label="Madde '+esc(a.n)+'"></button>';}).join('');
      k.setAttribute('data-n',s.n);
      if(k.parentNode!==s.el)s.el.appendChild(k);
      try{if(!localStorage.getItem(ATIF_IP)){localStorage.setItem(ATIF_IP,'1');bildir('§ Altı noktalı atıflara dokun: madde hemen açılır.');}}catch(e){}
    }catch(e){}
  }
  var MAD_A=null;
  function genis(){return window.matchMedia&&matchMedia('(min-width:1000px) and (orientation:landscape)').matches;}
  ic.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.kt-atif');if(!b||!G||CZ.acik)return;
    var k=b.parentNode,n=+k.getAttribute('data-n'),a=(G.atif[n]||[])[+b.getAttribute('data-i')];if(!a)return;
    if(a.v){var vk=varsK(G);if(!vk)return;a={no:vk,n:a.n,v:1};}
    e.preventDefault();e.stopPropagation();
    if(gor.classList.contains('yan')&&window.LEX_MV_YAN){window.LEX_MV_YAN(a.no,a.n);return;}
    madAc(a);
  });
  function madAc(a){
    MAD_A=a;
    $('kt-mad-ad').textContent='m. '+a.n;$('kt-mad-alt').textContent='';
    $('kt-mad-m').innerHTML='<p class="pm-kucuk" style="margin:0">Yükleniyor…</p>';
    $('kt-mad-git').textContent=genis()?'Yanda aç':'Mevzuatta aç';
    var kb=$('kt-mad-kn');kb.hidden=!a.v;if(a.v)kb.innerHTML='Bu dosyadaki yalın “m.” atıfları: <b>'+esc(kanAd(a.no))+'</b> · değiştir';
    $('kt-mad').hidden=false;
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-mad',function(){madKapat(true);});
    if(!window.LEX_MV_MADDE){$('kt-mad-m').textContent='Mevzuat yüklenemedi.';return;}
    window.LEX_MV_MADDE(a.no,a.n).then(function(r){
      if(MAD_A!==a)return;
      $('kt-mad-ad').textContent=r.kisa+' m. '+(r.m?r.m.n:a.n);$('kt-mad-alt').textContent=r.ad;
      if(!r.m){$('kt-mad-m').textContent='Bu kanunda '+a.n+'. madde bulunamadı.';return;}
      $('kt-mad-m').innerHTML=(r.m.b?'<h5>'+esc(r.m.b)+'</h5>':'')+esc(r.m.m||'');
      $('kt-mad-m').scrollTop=0;
    }).catch(function(){if(MAD_A===a)$('kt-mad-m').textContent='Mevzuat henüz indirilmedi. İnternete bağlıyken Mevzuat sekmesini bir kez aç; sonra internetsiz de çalışır.';});
  }
  function madKapat(geriden){
    if($('kt-mad').hidden)return;$('kt-mad').hidden=true;
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-mad');
  }
  $('kt-mad').addEventListener('click',function(e){if(e.target.getAttribute('data-kapat'))madKapat();});
  (function(){
    var P=null;
    function kaydirilir(el,panel){for(;el&&el!==panel;el=el.parentElement){if(el.scrollHeight>el.clientHeight+2&&/auto|scroll/.test(getComputedStyle(el).overflowY))return el;}return null;}
    document.addEventListener('touchstart',function(e){
      var t=e.target;if(e.touches.length!==1||!t.closest)return;
      var pn=t.closest('.kt-ort .kt-panel');if(!pn||!pn.querySelector('.kt-tut'))return;
      if(t.closest('button,input,select,textarea,a'))return;
      var sk=kaydirilir(t,pn);if(sk&&!t.closest('.kt-tut'))return;            // içerik kaydırılıyorsa dokunma
      if(!t.closest('.kt-tut')&&pn.scrollTop>0)return;
      P={pn:pn,y0:e.touches[0].clientY,dy:0,t0:Date.now(),kilit:false};
    },{passive:true});
    document.addEventListener('touchmove',function(e){
      if(!P)return;var dy=e.touches[0].clientY-P.y0;
      if(!P.kilit){if(Math.abs(dy)<8)return;if(dy<0){P=null;return;}P.kilit=true;P.pn.classList.add('kt-surukle');}
      P.dy=Math.max(0,dy);P.pn.style.transform='translateY('+P.dy+'px)';
      if(e.cancelable)e.preventDefault();
    },{passive:false});
    function bit(){
      if(!P)return;var p=P;P=null;if(!p.kilit)return;
      var hiz=p.dy/Math.max(1,Date.now()-p.t0),kapat=p.dy>Math.min(140,p.pn.offsetHeight*.3)||hiz>.6;
      p.pn.classList.remove('kt-surukle');p.pn.style.transition='transform .2s ease';
      if(kapat){
        p.pn.style.transform='translateY(100%)';
        setTimeout(function(){p.pn.style.transition='';p.pn.style.transform='';var pr=p.pn.parentNode&&p.pn.parentNode.querySelector('[data-kapat]');if(pr)pr.click();},190);
      }else{p.pn.style.transform='';setTimeout(function(){p.pn.style.transition='';},210);}
    }
    document.addEventListener('touchend',bit,{passive:true});document.addEventListener('touchcancel',bit,{passive:true});
  })();
  $('kt-mad-kapat').addEventListener('click',function(){madKapat();});
  $('kt-mad-kn').addEventListener('click',function(){madKapat();var g=G;if(g)setTimeout(function(){knSor(g,'',true);},window.LEX_GERI?80:0);});
  $('kt-mad-git').addEventListener('click',function(){
    var a=MAD_A;if(!a)return;madKapat();
    setTimeout(function(){
      if(genis()&&G){if(!gor.classList.contains('yan'))yanAc();if(window.LEX_MV_YAN)window.LEX_MV_YAN(a.no,a.n);return;}
      if(G){kapat();if(window.LEX_GERI)window.LEX_GERI.dus('kt-gor');}
      var sbk=sbAcikMi();if(sbk)sbKapat();
      setTimeout(function(){if(window.LEX_MV_AC)window.LEX_MV_AC(a.no,a.n);},window.LEX_GERI?(sbk?260:120):0);
    },window.LEX_GERI?80:0);
  });


  // ---------- taranmış PDF: sayfayı oku (OCR, Tesseract.js) -> atıfları bul ----------
  var TES_URL='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',TESP=null,OCRW=null,OCRWP=null,OCR_IS=false;
  function tesYukle(){
    if(window.Tesseract)return Promise.resolve(window.Tesseract);
    if(!TESP)TESP=new Promise(function(ok,hata){var sc=document.createElement('script');sc.src=TES_URL;sc.async=true;sc.crossOrigin='anonymous';
      sc.onload=function(){window.Tesseract?ok(window.Tesseract):hata(new Error('yok'));};sc.onerror=function(){TESP=null;sc.remove();hata(new Error('ag'));};document.head.appendChild(sc);});
    return TESP;
  }
  function ocrYuz(t){$('kt-ocr-yuz').textContent=t||'';}
  function ocrIsci(){
    if(OCRWP)return OCRWP;
    OCRWP=tesYukle().then(function(T){
      return T.createWorker('tur',1,{logger:function(m){
        if(m&&/loading|initializ/i.test(m.status||'')&&m.progress<1)ocrYuz(Math.round((m.progress||0)*100)+'%');
      }});
    }).then(function(w){OCRW=w;ocrYuz('');return w;}).catch(function(e){OCRWP=null;throw e;});
    return OCRWP;
  }
  function ocrBirak(){var w=OCRW;OCRW=null;OCRWP=null;if(w)try{w.terminate();}catch(e){}}
  function ocrDugme(g){
    if(G!==g)return;var b=$('kt-ocr-ac');b.hidden=false;
    b.classList.toggle('acik',!!g.ocrAcik);
    b.setAttribute('aria-label',g.ocrAcik?'Atıf okuma açık (kapatmak için dokun)':'Taranmış sayfada atıfları bul');
  }
  var OCR_IP='lex-ocr-ipucu';
  $('kt-ocr-ac').addEventListener('click',function(){
    var g=G;if(!g)return;
    if(g.ocrAcik){g.ocrAcik=false;g.m.ocrAcik=false;g.ocrQ=[];metaYaz(g.m).catch(function(){});ocrDugme(g);$('kt-ocr-ac').classList.remove('calis');ocrYuz('');bildir('Atıf okuma kapatıldı. Okunmuş sayfalar kalır.');return;}
    g.ocrAcik=true;g.m.ocrAcik=true;metaYaz(g.m).catch(function(){});ocrDugme(g);
    var ilk=!window.Tesseract&&!localStorage.getItem(OCR_IP);
    bildir(ilk?'Okuma motoru bir kez indiriliyor (~5 MB). Sonra internetsiz çalışır; açtığın sayfalar birkaç saniyede okunur.':'Taranmış sayfalar okunuyor; atıflar birkaç saniyede belirir.');
    tumS(g).forEach(function(s){var L=g.atif[s.n];if(s.canvas&&L&&L.taranmis&&!L.okundu)ocrSira(g,s.n);});
  });
  function ocrSira(g,n){
    if(g.ocrQ.indexOf(n)<0)g.ocrQ.push(n);
    ocrCalis(g);
  }
  async function ocrCalis(g){
    if(OCR_IS)return;OCR_IS=true;
    var b=$('kt-ocr-ac');
    try{
      while(G===g&&g.ocrAcik&&g.ocrQ.length){
        // önce ekranda görünen sayfa
        var sec=0;for(var i=0;i<g.ocrQ.length;i++){var s=sayfaS(g,g.ocrQ[i]);if(s&&s.el&&isGorunur(g,s)&&Math.abs(g.ocrQ[i]-g.sayfa)<=1){sec=i;break;}}
        var n=g.ocrQ.splice(sec,1)[0],L=g.atif[n];if(!L||L.okundu)continue;
        var sy=sayfaS(g,n);if(!sy||!sy.el||!isGorunur(g,sy))continue; // uzaklaştıysa: yeniden görününce sıraya girer
        b.classList.add('calis');
        var w=await ocrIsci();if(G!==g||!g.ocrAcik)break;
        try{localStorage.setItem(OCR_IP,'1');}catch(e){}
        ocrYuz(g.pdf?'s.'+n:'…');
        var c=document.createElement('canvas'),ctx;
        if(g.pdf){
          var page=await g.pdf.getPage(n),v1=page.getViewport({scale:1});
          var olcek=Math.min(3,1800/Math.max(1,v1.width)),vp=page.getViewport({scale:olcek});
          c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
          ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
          await page.render({canvasContext:ctx,viewport:vp}).promise;
        }else{
          var rk=Math.min(2.5,2600/Math.max(g.nw,g.nh,1));if(Math.max(g.nw,g.nh)*rk<1200)rk=1200/Math.max(g.nw,g.nh,1);
          c.width=Math.round(g.nw*rk);c.height=Math.round(g.nh*rk);
          ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(g.img,0,0,c.width,c.height);
        }
        try{arkaDuzelt(c);}catch(e){}
        if(G!==g)break;
        var r=await w.recognize(c);
        var A=atifSatir(ocrSatir(r&&r.data),varsK(g),c.width,c.height);
        c.width=c.height=0;
        A.taranmis=true;A.okundu=true;g.atif[n]=A;
        if(!g.m.ocr||typeof g.m.ocr!=='object')g.m.ocr={};
        g.m.ocr[n]=A.map(function(a){var o={x:+a.x.toFixed(4),y:+a.y.toFixed(4),w:+a.w.toFixed(4),h:+a.h.toFixed(4),no:a.no,n:a.n};if(a.v)o.v=1;return o;});
        if(A.yalin&&!varsK(g))knSor(g,A.metin);
        metaYaz(g.m).catch(function(){});
        if(sy.canvas&&G===g)atifKatman(g,sy);
      }
    }catch(e){
      if(G===g){g.ocrAcik=false;ocrDugme(g);bildir(navigator.onLine===false?'Okuma motoru ilk kullanımda internetten bir kez inmeli. İnternete bağlanıp tekrar dene.':'Sayfa okunamadı. Biraz sonra tekrar dene.');}
    }finally{OCR_IS=false;b.classList.remove('calis');ocrYuz('');}
  }
  function ocrSatir(d){
    var S=[];if(!d)return S;
    var satir=d.lines||[];
    if(!satir.length&&d.blocks)d.blocks.forEach(function(bl){(bl.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){satir.push(l);});});});
    satir.forEach(function(l){
      var ws=(l.words||[]).filter(function(w){return w&&w.text&&w.bbox;});if(!ws.length)return;
      var sa={t:'',x1:[],x2:[],ust:l.bbox?l.bbox.y0-2:ws[0].bbox.y0,yuk:0};
      var alt=l.bbox?l.bbox.y1+2:ws[0].bbox.y1;sa.yuk=alt-sa.ust;
      ws.forEach(function(w,k){
        var bx=w.bbox,t=String(w.text);
        if(k){sa.t+=' ';sa.x1.push(ws[k-1].bbox.x1);sa.x2.push(bx.x0);}
        var top=olc(t)||t.length,once=0,gen=bx.x1-bx.x0;
        for(var i=0;i<t.length;i++){var son=olc(t.slice(0,i+1));sa.t+=t[i];sa.x1.push(bx.x0+gen*once/top);sa.x2.push(bx.x0+gen*son/top);once=son;}
      });
      S.push(sa);
    });
    return S;
  }




  // fotoğraf/tarama: her pikseli çevresinin ortalamasına böl -> gölge ve renkli ışık gider, yazı koyulaşır
  function arkaDuzelt(c){
    var W=c.width,H=c.height,ctx=c.getContext('2d',{willReadFrequently:true}),im=ctx.getImageData(0,0,W,H),d=im.data,n=W*H;
    var gr=new Float32Array(n),i,x,y;
    for(i=0;i<n;i++)gr[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;
    var W1=W+1,ig=new Float64Array(W1*(H+1));
    for(y=1;y<=H;y++){var sat=0,o=y*W1,p=(y-1)*W1,r=(y-1)*W;for(x=1;x<=W;x++){sat+=gr[r+x-1];ig[o+x]=ig[p+x]+sat;}}
    var R=Math.max(12,Math.round(Math.max(W,H)/90));
    for(y=0;y<H;y++){
      var y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);
      for(x=0;x<W;x++){
        var x0=Math.max(0,x-R),x1=Math.min(W,x+R+1);
        var ort=(ig[y1*W1+x1]-ig[y0*W1+x1]-ig[y1*W1+x0]+ig[y0*W1+x0])/((x1-x0)*(y1-y0));
        var v=gr[y*W+x]/Math.max(ort,1)*255;v=(v-150)*2.43;v=v<0?0:v>255?255:v;
        i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=v;
      }
    }
    ctx.putImageData(im,0,0);
  }

  // ---------- resim dosyası: tek "sayfa" gibi ----------
  function sayfaS(g,n){return g.pdf?g.sayfalar[n-1]:(n===1?g.resimS:null);}
  function tumS(g){return g.pdf?g.sayfalar:(g.resimS?[g.resimS]:[]);}
  function resimAtif(g){
    if(G!==g||!g.resimS)return;
    var oc=g.m.ocr&&g.m.ocr[1],A=oc?oc.slice():[];A.taranmis=true;if(oc)A.okundu=true;
    g.atif[1]=A;g.taranmis=true;ocrDugme(g);
    atifKatman(g,g.resimS);
  }

  // ---------- dosyanın kanunu: yalın "m. 62" atıfları hangi kanuna? ----------
  function varsK(g){var k=g.m.kanun;if(k==='-')return '';return (k&&KAN_NO[k])?k:dersKanun(g.m.ders);}
  function kanAd(no){for(var i=0;i<KAN_AD.length;i++)if(KAN_AD[i][0]===no){var a=KAN_AD[i][1];return a[0]==='Anayasa'?'Anayasa':a[0];}return no;}
  var KN_IP=[['2004',/icra|haciz|iflas|ilam|ilâm|konkordato|takip|ödeme emri|itiraz/g],['5237',/suç|ceza|fail|kast|taksir|mağdur/g],['5271',/soruşturma|kovuşturma|sanık|şüpheli|savcı|tutuklama/g],
    ['6098',/borç|alacak|sözleşme|tazminat|haksız fiil|temerrüt|kefil/g],['4721',/zilyet|mülkiyet|tapu|miras|mirasçı|evlilik|boşanma|velayet|vasi|ayni hak|irtifak/g],
    ['6102',/şirket|tacir|ticari|kambiyo|bono|poliçe|anonim|limited/g],['6100',/dava şartı|ispat|delil|istinaf|temyiz|ön inceleme|ihtiyati tedbir/g],
    ['2709',/anayasa|temel hak|yasama|yürütme|cumhurbaşkanı|anayasa mahkemesi/g],['4857',/işçi|işveren|kıdem|ihbar|fesih|iş sözleşmesi/g],['2577',/idari|iptal davası|tam yargı|idare mahkemesi/g],
    ['5718',/yabancı|tanıma|tenfiz|kanunlar ihtilafı/g],['5326',/kabahat|idari para cezası/g]];
  function knTahmin(t){
    t=String(t||'').toLocaleLowerCase('tr');var en='',ep=2;
    KN_IP.forEach(function(x){var p=(t.match(x[1])||[]).length;if(p>ep){ep=p;en=x[0];}});
    return en;
  }
  var KN=null;
  function knSor(g,metin,elle){
    if(G!==g||KN||(!elle&&(g.knSoruldu||g.m.kanun)))return;
    g.knSoruldu=true;
    var tah=elle?(varsK(g)||''):knTahmin(metin);
    KN={g:g,sec:tah};
    $('kt-kn-ac').textContent=elle?'Bu dosyada kanun adı yazmayan “m. 62” gibi atıflar bu kanundan açılır.':'Bu sayfada kanun adı yazmayan “m. 62” gibi atıflar var. Kanunu seçersen onlara da dokunup maddeyi açabilirsin. Bir kez sorulur.';
    var KL=KAN_AD.slice();if(tah)KL.sort(function(x,y){return (y[0]===tah)-(x[0]===tah);});
    $('kt-kn-l').innerHTML=KL.map(function(x){var no=x[0],on=no===tah;return '<button type="button" class="kt-eb'+(on?' on':'')+'" role="radio" aria-checked="'+(on?'true':'false')+'" data-k="'+no+'">'+esc(kanAd(no))+(on&&!elle?'<small>tahmin</small>':'')+'</button>';}).join('');
    $('kt-kn').hidden=false;
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-kn',function(){knKapat(null,true);});
  }
  function knKapat(no,geriden){
    if(!KN)return;var k=KN;KN=null;$('kt-kn').hidden=true;
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-kn');
    var g=k.g;if(no==null||G!==g)return;
    g.m.kanun=no;metaYaz(g.m).catch(function(){});
    // sayfaları yeniden tara (OCR sonuçları korunur; yalın atıflar tıklamada güncel kanunu kullanır)
    var eski=g.atif;g.atif={};
    tumS(g).forEach(function(s){var L=eski[s.n];if(L&&L.okundu){var A=(g.m.ocr&&g.m.ocr[s.n])||[];A=A.slice();A.taranmis=true;A.okundu=true;g.atif[s.n]=A;}});
    tumS(g).forEach(function(s){if(s.canvas){if(s.atk){s.atk.innerHTML='';}if(!g.atif[s.n]&&!g.pdf){var R=[];R.taranmis=true;g.atif[s.n]=R;}atifKatman(g,s);}});
    if(no!=='-')bildir('Yalın “m.” atıfları artık '+kanAd(no)+' maddesi olarak açılır.');
  }
  $('kt-kn-l').addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b||!KN)return;KN.sec=b.getAttribute('data-k');[].forEach.call(this.querySelectorAll('[data-k]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on?'true':'false');});});
  $('kt-kn-tamam').addEventListener('click',function(){if(KN)knKapat(KN.sec||'-');});
  $('kt-kn-yok').addEventListener('click',function(){knKapat('-');});
  $('kt-kn').addEventListener('click',function(e){if(e.target.getAttribute('data-kapat'))knKapat(null);});

  // ---------- notlu paylaşım: PDF (notlu sayfalar / tümü) ya da bu sayfa resim ----------
  function notSay(m){var n=0,o=m&&m.not;if(o&&typeof o==='object')for(var k in o)if(o[k]&&o[k].length)n++;return n;}
  var DS=null,DS_TUM_SINIR=150;
  var PAY_IK='<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M6.5 11H5.5a1.5 1.5 0 0 0-1.5 1.5v6.5A1.5 1.5 0 0 0 5.5 20.5h13a1.5 1.5 0 0 0 1.5-1.5v-6.5A1.5 1.5 0 0 0 18.5 11h-1"/>',IND_IK='<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>';
  function dsAc(m,g,mod,oto){
    DS={m:m,g:g,dosya:null,calis:false,iptal:false,oto:!!oto,mod:mod||'paylas'};
    var im=DS.mod==='indir';
    $('kt-ds').classList.toggle('kt-ds-indir',im);$('kt-ds-bt').textContent=im?'İndir':'Notlarımla paylaş';
    $('kt-ds-bi').innerHTML=im?IND_IK:PAY_IK;
    var ns=notSay(m);
    $('kt-ds-ad').textContent=m.ad+(ns?' · '+ns+' sayfada not var':' · henüz not yok');
    $('kt-ds-notlu').disabled=!ns;$('kt-ds-notlu').textContent='Notlu sayfalar · PDF'+(ns?' ('+ns+' sayfa)':'');
    var rs=m.tur!=='pdf';
    $('kt-ds-resim').hidden=rs?false:!g;$('kt-ds-tum').hidden=rs;
    $('kt-ds-resim').textContent=rs?'Notlu resim · JPG':'Bu sayfa · resim';
    if(rs){$('kt-ds-notlu').disabled=false;$('kt-ds-notlu').textContent='Notlu resim · PDF'+(ns?'':' (not yok)');}
    $('kt-ds-sec').hidden=false;$('kt-ds-is').hidden=true;$('kt-ds-hazir').hidden=true;
    $('kt-ds').hidden=false;
    if(window.LEX_GERI)window.LEX_GERI.ekle('kt-ds',function(){dsKapat(true);});
    // dosya menüsünden İndir: seçenek sormadan notlu çıktıyı üretip kaydet (ilerleme çubuğu görünür)
    if(oto&&im){var d0=DS;$('kt-ds-sec').hidden=true;dsSec(d0,rs?'resim':'tum');}
  }
  function dsKapat(geriden){
    if($('kt-ds').hidden)return;$('kt-ds').hidden=true;if(DS)DS.iptal=true;DS=null;
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('kt-ds');
  }
  $('kt-ds').addEventListener('click',function(e){if(e.target.getAttribute('data-kapat'))dsKapat();});
  $('kt-sb-ac').addEventListener('click',function(){if(!G||G.m.tur!=='pdf')return;var g=G;$('kt-ipucu')&&$('kt-ipucu').remove();
    if(CZ.acik){cizKapat(false);setTimeout(function(){if(G===g)sbAc(g.m);},350);}else sbAc(g.m);});
  function ipucuOzet(m){
    if(m.tur!=='pdf')return;try{if(localStorage.getItem('lex-ipucu-ozet'))return;localStorage.setItem('lex-ipucu-ozet','1');}catch(e){return;}
    setTimeout(function(){var gr=$('kt-gor');if(!gr||gr.hidden||$('kt-ipucu'))return;var d=document.createElement('div');d.id='kt-ipucu';d.className='kt-ipucu';d.setAttribute('role','status');
      d.innerHTML='Bu notun önemli cümlelerini görebilirsin: üstteki <b>Odak Okuma</b> düğmesine dokun. <small>(Beta)</small><button type="button" aria-label="Kapat">×</button>';
      d.addEventListener('click',function(){d.remove();});gr.appendChild(d);setTimeout(function(){if(d.parentNode)d.remove();},9000);},1500);
  }
  $('kt-ds-ac').addEventListener('click',function(){if(G){var g=G;if(CZ.acik){cizKapat(false);setTimeout(function(){if(G===g)dsAc(g.m,g);},350);}else dsAc(g.m,g);}});
  $('kt-di-ac').addEventListener('click',function(){if(G){var g=G;if(CZ.acik){cizKapat(false);setTimeout(function(){if(G===g)dsAc(g.m,g,'indir',true);},350);}else dsAc(g.m,g,'indir',true);}});
  async function dsSec(d,t){
    if(!d||d.calis)return;
    await dsUret(d,t);
    if(d.mod==='indir'&&DS===d){
      $('kt-ds-paylas').hidden=true;if(d.oto)$('kt-ds-hazir').hidden=true;
      if(d.dosya){dsDurum('Kaydediliyor…',1);var so2=await dosyaKaydet(d.dosya,d.dosya.name,d.dosya.type);if(DS===d)dsKapat();}
      else if(d.oto&&DS===d){d.oto=false;$('kt-ds-sec').hidden=false;}
    }
  }
  $('kt-ds-sec').addEventListener('click',function(e){
    var b=e.target.closest('[data-s]');if(!b||b.disabled||!DS||DS.calis)return;
    dsSec(DS,b.getAttribute('data-s'));
  });
  function dsDurum(t,o){$('kt-ds-durum').textContent=t;if(o!=null)$('kt-ds-dolu').style.width=Math.round(o*100)+'%';}
  function filigran(ctx,W,H){
    var f=Math.max(11,Math.round(W*.016));
    ctx.save();ctx.font='600 '+f+'px Georgia, serif';ctx.textAlign='right';ctx.textBaseline='bottom';
    ctx.fillStyle='rgba(255,255,255,.85)';var t='§ Lex Odak · lexodak.com',w=ctx.measureText(t).width;
    ctx.fillRect(W-w-f*1.4,H-f*2.1,w+f*1.0,f*1.6);
    ctx.fillStyle='rgba(77,26,34,.78)';ctx.fillText(t,W-f*.9,H-f*.65);ctx.restore();
  }
  async function sayfaResmi(pdf,n,notL){
    var page=await pdf.getPage(n),v1=page.getViewport({scale:1});
    var olcek=Math.min(2.2,1700/Math.max(v1.width,1));if(v1.width*v1.height*olcek*olcek>6e6)olcek=Math.sqrt(6e6/(v1.width*v1.height));
    var vp=page.getViewport({scale:olcek}),c=document.createElement('canvas');
    c.width=Math.max(1,Math.floor(vp.width));c.height=Math.max(1,Math.floor(vp.height));
    var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;
    (notL||[]).forEach(function(st){cizgi(ctx,st,c.width,c.height);});
    filigran(ctx,c.width,c.height);
    try{page.cleanup();}catch(e){}
    var b=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',.86);});
    var r={pw:c.width,ph:c.height,w:v1.width,h:v1.height,jpg:new Uint8Array(await b.arrayBuffer()),blob:b};
    c.width=c.height=0;return r;
  }
  function pdfYap(sayfalar){
    var enc=new TextEncoder(),par=[],off=[],boy=0;
    function yaz(x){var u=typeof x==='string'?enc.encode(x):x;par.push(u);boy+=u.length;}
    function obj(i,f){off[i]=boy;yaz(i+' 0 obj\n');f();yaz('\nendobj\n');}
    var n=sayfalar.length,kids=[];
    for(var i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
    yaz('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1,function(){yaz('<< /Type /Catalog /Pages 2 0 R >>');});
    obj(2,function(){yaz('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
    sayfalar.forEach(function(s,i){
      var p=3+i*3,w=s.w.toFixed(2),h=s.h.toFixed(2),ic_='q '+w+' 0 0 '+h+' 0 0 cm /Im0 Do Q';
      obj(p,function(){yaz('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 '+(p+2)+' 0 R >> >> /Contents '+(p+1)+' 0 R >>');});
      obj(p+1,function(){yaz('<< /Length '+ic_.length+' >>\nstream\n'+ic_+'\nendstream');});
      obj(p+2,function(){yaz('<< /Type /XObject /Subtype /Image /Width '+s.pw+' /Height '+s.ph+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+s.jpg.length+' >>\nstream\n');yaz(s.jpg);yaz('\nendstream');});
    });
    var top=3+n*3,xr=boy,t='xref\n0 '+top+'\n0000000000 65535 f \n';
    for(var j=1;j<top;j++)t+=('0000000000'+off[j]).slice(-10)+' 00000 n \n';
    yaz(t+'trailer\n<< /Size '+top+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF\n');
    return new Blob(par,{type:'application/pdf'});
  }
  /* metni koruyan notlu PDF: orijinal sayfaların üstüne yalnızca notlar şeffaf katman olarak eklenir */
  var pdfLibP=null;
  function pdfLibYukle(){if(window.PDFLib)return Promise.resolve(window.PDFLib);if(pdfLibP)return pdfLibP;
    pdfLibP=new Promise(function(ok,hata){var sc=document.createElement('script');sc.src='lib/pdf-lib.min.js';sc.onload=function(){window.PDFLib?ok(window.PDFLib):hata(new Error('pdflib'));};sc.onerror=function(){pdfLibP=null;hata(new Error('pdflib'));};document.head.appendChild(sc);});return pdfLibP;}
  // fosforlu (Multiply) vuruşlar yalnız yazıyla karışmalı; damga, kalem, şekil, boya vb. opak (normal karışım) kalmalı
  function fosforluMu(st){return st&&(st.t==='f'||(st.t==='b'&&st.o===0));}
  function katmanPng(c){return new Promise(function(ok){c.toBlob(ok,'image/png');}).then(function(b){return b.arrayBuffer();}).then(function(a){c.width=c.height=0;return new Uint8Array(a);});}
  async function katmanResmi(pdf,n,notL){
    var page=await pdf.getPage(n),v1=page.getViewport({scale:1});
    var olcek=Math.min(2.2,1700/Math.max(v1.width,1));if(v1.width*v1.height*olcek*olcek>6e6)olcek=Math.sqrt(6e6/(v1.width*v1.height));
    var W=Math.max(1,Math.floor(v1.width*olcek)),H=Math.max(1,Math.floor(v1.height*olcek));
    try{page.cleanup();}catch(e){}
    var fos=[],dig=[];(notL||[]).forEach(function(st){(fosforluMu(st)?fos:dig).push(st);});
    var r={mul:null,nor:null};
    if(fos.length){
      var c1=document.createElement('canvas');c1.width=W;c1.height=H;var x1=c1.getContext('2d');
      fos.forEach(function(st){cizgi(x1,st,W,H);});
      r.mul=await katmanPng(c1);
    }
    var c2=document.createElement('canvas');c2.width=W;c2.height=H;var x2=c2.getContext('2d');
    dig.forEach(function(st){cizgi(x2,st,W,H,true);});
    filigran(x2,W,H);
    r.nor=await katmanPng(c2);
    return r;
  }
  async function metinliPdf(d,pdf,liste,notlarM){
    var L=await pdfLibYukle(),blob=await blobOku(d.m.id);if(!blob)throw new Error('yok');
    var doc=await L.PDFDocument.load(new Uint8Array(await blob.arrayBuffer()),{ignoreEncryption:true,updateMetadata:false});
    var pages=doc.getPages();if(pages.length!==pdf.numPages)throw new Error('sayfa');
    var i;for(i=0;i<liste.length;i++){if((pages[liste[i]-1].getRotation().angle||0)%360)throw new Error('donuk');}
    for(i=0;i<liste.length;i++){
      if(d.iptal||DS!==d)return null;
      dsDurum('Sayfa '+(i+1)+' / '+liste.length+' hazırlanıyor…',i/liste.length);
      var pg=pages[liste[i]-1],cb=pg.getCropBox(),kat=await katmanResmi(pdf,liste[i],notlarM[liste[i]]);
      if(kat.mul){var im1=await doc.embedPng(kat.mul);pg.drawImage(im1,{x:cb.x,y:cb.y,width:cb.width,height:cb.height,blendMode:L.BlendMode.Multiply});}
      var im=await doc.embedPng(kat.nor);pg.drawImage(im,{x:cb.x,y:cb.y,width:cb.width,height:cb.height});
    }
    var cikis;
    {cikis=await L.PDFDocument.create();var kop=await cikis.copyPages(doc,liste.map(function(n){return n-1;}));kop.forEach(function(k){cikis.addPage(k);});}
    var bayt=await cikis.save({useObjectStreams:true});
    var dog=await L.PDFDocument.load(bayt,{ignoreEncryption:true});if(dog.getPageCount()!==liste.length)throw new Error('dogrulama');
    return new Blob([bayt],{type:'application/pdf'});
  }
  // resim dosyası: tek sayfalık belge gibi (JPG ya da PDF); notlar m.not[1]
  async function dsResimUret(d,tur){
    var im=null,c=null;
    try{
      var blob=(d.g&&!d.g.kapali&&d.g.blob)||await blobOku(d.m.id);if(!blob)throw new Error('yok');
      im=await resimCoz(blob);
      if(d.iptal||DS!==d)return;
      var nw=im.w,nh=im.h,k=Math.min(1,3000/Math.max(nw,nh));
      if(nw*nh*k*k>8e6)k=Math.sqrt(8e6/(nw*nh));
      c=document.createElement('canvas');c.width=Math.max(1,Math.round(nw*k));c.height=Math.max(1,Math.round(nh*k));
      var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im.src,0,0,c.width,c.height);
      dsDurum('Notlar işleniyor…',.5);
      var L=(d.m.not&&typeof d.m.not==='object'&&d.m.not[1])||[];
      L.forEach(function(st){cizgi(ctx,st,c.width,c.height);});
      filigran(ctx,c.width,c.height);
      var b=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',.9);});
      if(!b)throw new Error('blob');
      var ad=uzantisiz(d.m.ad||'dosya').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,'_').slice(0,100);
      if(tur==='resim')d.dosya=new File([b],ad+' (notlu).jpg',{type:'image/jpeg'});
      else{
        var ps=842/Math.max(c.width,c.height);
        d.dosya=new File([pdfYap([{pw:c.width,ph:c.height,w:c.width*ps,h:c.height*ps,jpg:new Uint8Array(await b.arrayBuffer())}])],ad+' (notlu).pdf',{type:'application/pdf'});
      }
      if(d.iptal||DS!==d)return;
      dsDurum('Hazır: '+d.dosya.name+' · '+boyutYaz(d.dosya.size),1);
      $('kt-ds-hazir').hidden=d.mod==='indir';
      $('kt-ds-paylas').hidden=!(window.Capacitor||(navigator.canShare&&navigator.share&&navigator.canShare({files:[d.dosya]})));
    }catch(e){
      if(DS===d)dsDurum('Hazırlanamadı. Dosya çok büyük ya da bozuk olabilir.',0);
    }finally{
      d.calis=false;if(c){c.width=c.height=0;}if(im)im.kapat();
    }
  }
  async function dsUret(d,tur){
    d.calis=true;$('kt-ds-sec').hidden=true;$('kt-ds-is').hidden=false;$('kt-ds-hazir').hidden=true;dsDurum('Hazırlanıyor…',0);
    if(d.m.tur!=='pdf')return dsResimUret(d,tur);
    var pdf=null,gorev=null,kendi=false;
    try{
      if(d.g&&d.g.pdf&&!d.g.kapali)pdf=d.g.pdf;
      else{
        var lib=await pdfjsYukle(),blob=await blobOku(d.m.id);if(!blob)throw new Error('yok');
        gorev=lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),wasmUrl:'./',isEvalSupported:false,enableScripting:false});
        pdf=await gorev.promise;kendi=true;
      }
      var notlarM=(d.m.not&&typeof d.m.not==='object')?d.m.not:{},liste=[],i;
      if(tur==='resim')liste=[d.g.sayfa||1];
      else if(tur==='notlu'){for(i=1;i<=pdf.numPages;i++)if(notlarM[i]&&notlarM[i].length)liste.push(i);}
      else{if(pdf.numPages>DS_TUM_SINIR){dsDurum('Bu PDF '+pdf.numPages+' sayfa. Telefon zorlanmasın diye bütün PDF en çok '+DS_TUM_SINIR+' sayfa olabilir; notlu sayfaları paylaş.',0);d.calis=false;return;}
        for(i=1;i<=pdf.numPages;i++)liste.push(i);}
      if(!liste.length){dsDurum('Paylaşılacak notlu sayfa yok.',0);d.calis=false;return;}
      var ad=uzantisiz(d.m.ad||'dosya').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,'_').slice(0,100);
      if(tur!=='resim'){
        var mb=null;try{mb=await metinliPdf(d,pdf,liste,notlarM);}catch(e){mb=null;}
        if(d.iptal||DS!==d)return;
        if(mb){d.dosya=new File([mb],ad+' (notlu).pdf',{type:'application/pdf'});
          dsDurum('Hazır: '+d.dosya.name+' · '+boyutYaz(d.dosya.size),1);$('kt-ds-hazir').hidden=d.mod==='indir';
          $('kt-ds-paylas').hidden=!(window.Capacitor||(navigator.canShare&&navigator.share&&navigator.canShare({files:[d.dosya]})));return;}
      }
      var S=[];
      for(i=0;i<liste.length;i++){
        if(d.iptal||DS!==d)return;
        dsDurum('Sayfa '+(i+1)+' / '+liste.length+' hazırlanıyor…',i/liste.length);
        S.push(await sayfaResmi(pdf,liste[i],notlarM[liste[i]]));
      }
      if(d.iptal||DS!==d)return;
      var ad=uzantisiz(d.m.ad||'dosya').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,'_').slice(0,100);
      if(tur==='resim')d.dosya=new File([S[0].blob],ad+' - s'+liste[0]+'.jpg',{type:'image/jpeg'});
      else d.dosya=new File([pdfYap(S)],ad+' (notlu).pdf',{type:'application/pdf'});
      S=null;
      dsDurum('Hazır: '+d.dosya.name+' · '+boyutYaz(d.dosya.size),1);
      $('kt-ds-hazir').hidden=d.mod==='indir';
      $('kt-ds-paylas').hidden=!(window.Capacitor||(navigator.canShare&&navigator.share&&navigator.canShare({files:[d.dosya]})));
    }catch(e){
      if(DS===d)dsDurum('Hazırlanamadı. Dosya çok büyük ya da bozuk olabilir.',0);
    }finally{
      d.calis=false;
      if(kendi&&pdf)try{pdf.destroy();}catch(e){}else if(gorev)try{gorev.destroy();}catch(e){}
    }
  }
  $('kt-ds-paylas').addEventListener('click',async function(){
    var d=DS;if(!d||!d.dosya)return;
    var so=await window.LEX_DOSYA(d.dosya,d.dosya.name,d.dosya.type,null,{baslik:d.dosya.name});
    if(so==='paylasildi')dsKapat();else if(so==='hata')bildir('Paylaşılamadı; İndir ile kaydedebilirsin.');
  });
  $('kt-ds-indir').addEventListener('click',function(){
    var d=DS;if(!d||!d.dosya)return;
    dosyaKaydet(d.dosya,d.dosya.name,d.dosya.type);
  });

  // ---------- yedek kancası ----------
  window.LEX_KUT_YEDEK={
    topla:async function(){
      var out=[], meta;
      try{meta=await metaOku();}catch(e){return out;}
      for(var i=0;i<meta.length;i++){
        var b=await blobOku(meta[i].id);
        if(b)out.push({yol:'dosyalar/'+meta[i].id+'/'+guvenliAd(meta[i]),blob:b});
      }
      var vard={};out.forEach(function(o){vard[o.yol.split('/')[1]]=1;});
      var gecerli=meta.filter(function(m){return vard[m.id];});
      out.push({yol:'dosyalar/_liste.json',blob:new Blob([JSON.stringify(gecerli)],{type:'application/json'})});
      return out;
    },
    yukle:async function(dosyalar){
      var liste=null, blobs={}, i;
      for(i=0;i<dosyalar.length;i++){
        var yol=String(dosyalar[i].yol||'');
        if(yol==='dosyalar/_liste.json'){
          try{
            var tx=dosyalar[i].blob.text?await dosyalar[i].blob.text():await new Promise(function(ok,h){var r=new FileReader();r.onload=function(){ok(r.result);};r.onerror=h;r.readAsText(dosyalar[i].blob);});
            liste=JSON.parse(tx);
          }catch(e){liste=null;}
        }else{
          var p=yol.split('/');
          if(p.length>=3&&p[0]==='dosyalar')blobs[p[1]]=dosyalar[i].blob;
        }
      }
      if(!Array.isArray(liste))liste=[];
      var db=await idbAc();
      await islem(['meta','veri'],'readwrite',function(t){
        t.objectStore('meta').clear();t.objectStore('veri').clear();
        liste.forEach(function(m){
          if(!m||!m.id||!blobs[m.id])return;
          var tip=m.mime||'';
          var b=blobs[m.id];
          if(tip&&b.type!==tip)b=b.slice(0,b.size,tip);
          t.objectStore('veri').put({id:m.id,blob:b});
          t.objectStore('meta').put(m);
        });
      });
      yenile();
    }
  };

  // ---------- ŞABLON (özet · tanımlar · ilgili maddeler) ----------
  var SB_ORAN={k:.1,o:.2,u:.3}, SB_AD={k:'Kısa',o:'Orta',u:'Uzun'}, SB_KAY='lex-sb-kaynak';
  var SB_BOL=[['n','Sınav notları'],['z','Odak Okuma'],['b','Tablolar'],['t','Kavramlar ve tanımlar'],['s','Şartlar / unsurlar'],['i','İstisnalar'],['a','İlgili maddeler'],['d','Kararlar'],['g','Görüşler'],['e','Örnekler'],['y','Ek bilgi (notu derleyen eklemiş)'],['q','Deneme soruları']];
  var SB_SOL=['n','z'];
  var SB_ACIK={n:1,z:1,b:1,t:1,s:1};
  var sbEl=$('sb-pnl'), sbIc=$('sb-ic'), sbMsg=$('sb-msg'), sbKay=$('sb-kaydir');
  var SB=null, sbLP=null, sbNotT=0;
  function sbAcikMi(){return !!SB&&!sbEl.hidden;}
  function sbYukle(){
    if(window.LEXOZET)return Promise.resolve(window.LEXOZET);
    if(!sbLP){
      sbLP=new Promise(function(ok,hata){
        var sc=document.createElement('script');sc.src='ozet.js';
        sc.onload=function(){if(window.LEXOZET)ok(window.LEXOZET);else{sbLP=null;hata(new Error('yok'));}};
        sc.onerror=function(){sbLP=null;hata(new Error('yok'));};
        document.head.appendChild(sc);
      });
    }
    return sbLP;
  }
  // dosya adı → sade başlık (uzantı, zaman damgası, sayaç, alt çizgi temizlenir)
  function sbTemizAd(ad){
    if(window.LEXOZET&&LEXOZET.dosyaBasligi)return LEXOZET.dosyaBasligi(ad);
    return String(ad||'').replace(/\.(pptx?|pdf|docx?)(?=_|$)/i,'').replace(/[_\s]*\d{8}_\d{6}(_\d{1,4})?$/,'').replace(/_+/g,' ').trim()||String(ad||'');
  }
  function sbBaslik(){
    var m=SB.m,v=(m.sablon&&m.sablon.veri)||{},d=sbTemizAd(m.ad);
    if(v.mod==='sunum'&&v.baslik)return {t:v.baslik,alt:d,dosya:d};
    return {t:d,alt:'',dosya:d};
  }
  function sbKes(t,n){
    t=String(t||'');if(t.length<=n)return t;
    // önce sondaki parantez atfını at (atıf ortasında kesme)
    var y=t.replace(/\s*\([^()]*\)?\s*$/,'');
    if(y.length>=12&&y.length<=n)return y;
    if(y.length>=12)t=y;
    var k=t.substr(0,n).replace(/\s+\S*$/,'');if(!k)k=t.substr(0,n);
    var a=k.lastIndexOf('(');if(a>=0&&k.indexOf(')',a)<0&&a>=12)k=k.substr(0,a).replace(/[\s,;]+$/,'');
    return k.replace(/[\s,;:]+$/,'')+'…';
  }
  function sbNorm(t){return String(t||'').toLocaleLowerCase('tr').replace(/^tanım\s*:\s*/,'').replace(/[^a-zçğıöşü0-9]+/g,' ').replace(/^ | $/g,'');}
  function sbH(s){var h=5381,i;s=String(s);for(i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);}
  function sbId(k,o){return k+':'+sbH(k==='a'?o.kanun+'|'+o.madde:k==='b'?(o.baslik||'')+'|'+(o.sutunlar||[]).join('|')+'|'+((o.satirlar||[])[0]||[]).join('|'):k==='q'?(o.deneme||'')+'|'+(o.no||'')+'|'+o.t:(o.t||(o.maddeler&&o.maddeler[0])||''));}
  function sbOK(){var o=SB.m.sablon.oran||.1;return o<=.15?'k':(o>=.3?'u':'o');}
  /* hazırlanırken cübbeli aslan konuşur: cümleler sırayla değişir, panel kapanınca ya da sonuç gelince kendiliğinden durur */
  var SB_ASK_S=['Sayfaları dikkatle okuyorum…','Önemli cümleleri tek tek seçiyorum.','Kanun maddelerini kontrol ediyorum.','Neredeyse hazır, az kaldı!','Cübbemi düzelttim, son dokunuşlar…','Biraz sabır, değecek!'],SB_ASK_T=0;
  function sbAskHtml(){return '<div class="sb-ask" aria-hidden="true"><svg viewBox="0 0 120 120"><use href="#mf-aslan"/></svg><div class="sb-ask-b" id="sb-ask-b">Merhaba! Notunu senin için hazırlıyorum.</div></div>';}
  function sbAskBaslat(){
    clearInterval(SB_ASK_T);var i=0;
    SB_ASK_T=setInterval(function(){
      var b=document.getElementById('sb-ask-b');if(!b||sbMsg.hidden){clearInterval(SB_ASK_T);return;}
      b.classList.add('gec');
      setTimeout(function(){b.textContent=SB_ASK_S[i];i=(i+1)%SB_ASK_S.length;b.classList.remove('gec');},220);
    },3200);
  }
  function sbMesaj(h,yuk){sbKay.classList.toggle('sb-yukl',!!yuk);clearInterval(SB_ASK_T);sbMsg.hidden=false;sbIc.hidden=true;sbMsg.innerHTML=h+(yuk?sbAskHtml():'');if(yuk)sbAskBaslat();$('sb-yenile').hidden=true;$('sb-pay').hidden=true;$('sb-paybar').hidden=true;}
  function sbPanelAc(m){
    SB={m:m,ist:false,gorev:null,cv:{},tum:{}};
    $('sb-ad').textContent=sbBaslik().t;$('sb-ad').title=sbBaslik().alt||'';sbEl.hidden=false;sbKay.scrollTop=0;
    if(window.LEX_GERI)window.LEX_GERI.ekle('sb',function(){sbKapat(true);});
  }
  function sbKapat(geriden){
    var S=SB;if(!S)return;
    sbNotYaz();
    SB=null;
    if(S.gorev)try{S.gorev.destroy();}catch(e){}
    sbTamKapat();sbEl.hidden=true;sbIc.innerHTML='';sbMsg.innerHTML='';
    if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('sb');
    ciz();
  }
  $('sb-geri').addEventListener('click',function(){sbKapat();});
  function sbAc(m){
    if(!m)return;
    if(!sbVar(m)){sbCikar(m);return;}
    if(!sbAcikMi())sbPanelAc(m);
    sbCiz();
  }
  function sbBekle(){return new Promise(function(r){setTimeout(r,0);});}
  // ağır adımdan önce ilerleme çubuğu gerçekten ekrana çizilsin (setTimeout 0 boyamaya fırsat vermeyebilir)
  function sbBoya(){return new Promise(function(r){(window.requestAnimationFrame||setTimeout)(function(){setTimeout(r,30);});});}
  function sbPuan(t){return String(t||'').replace(/\s+/g,'').length;}
  /* metin katmanı kalitesi (0..1): düzgün Türkçe sözcük, sayı, madde/kısaltma karakterlerinin tüm karakterlere oranı.
     Temiz dijital metin ~0,96+, fotoğrafa gömülü kötü OCR 0,01–0,84 (test: kitap fotoğrafları; tesseract tur ile ~0,93+). */
  var SB_KALITE=.88,SB_HARF='A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû',SB_SES=/[aeıioöuüâîûAEIİOÖUÜ]/,
    SB_RE_S=new RegExp('^[(\\["“‘«]*['+SB_HARF+']{2,}(?:[\'’]['+SB_HARF+']+)?[.,;:!?)"”’»\\]]*$'),
    SB_RE_KAR=/[a-zçğıöşü][A-ZÇĞİÖŞÜ]/,
    SB_RE_N=new RegExp('^[(\\[]*\\d+(?:[.,/\\-]\\d+)*(?:[\\-/]?['+SB_HARF+']|[\'’°][a-zçğıöşü]+)?[.,;:)\\]]*$'),
    SB_RE_K=/^[(\[]*(?:m|md|mad|bkz|Bkz|vb|vs|s|S|sh|Sa|f|b|bnd|krş|Karş|vd|v|yd|N|C|Art|Abs|E|K|T|No|HD|CD|HGK|CGK|İBK|YİBK|§)\.?\d*[),;:\]]*$/,
    SB_RE_T=/^[(\[]*(?:[A-ZÇĞİÖŞÜ](?:['’][a-zçğıöşü]+)?|[IVX]{1,4}(?:\/\d)?)[.,;:)\]]*$/,   // tek büyük harf (A, B'nin) ve Roma rakamı (I, II/2): örnek ve kaynak gösterimi
    SB_RE_A=new RegExp('^[(\\[]*['+SB_HARF+']{2,}(?:[/-]['+SB_HARF+']{2,})+[.,;:)\\]]*$'),   // yazar listeleri: Keller/Schaufelberger,
    SB_RE_B=/^[(\[]*[A-ZÇĞİÖŞÜ]{2,6}(?:['’][a-zçğıöşü]+)?[.,;:)\]]*$/;
  function sbKalite(satir){
    var top=0,iyi=0;
    satir.forEach(function(l){String(l.t||'').replace(/[.…·_]{4,}/g,' ').split(/\s+/).forEach(function(x){if(!x)return;top+=x.length;   // içindekiler noktalı çizgisi kaliteyi düşürmesin (sayfa OCR'a gidip bozuluyordu)
      if(SB_RE_S.test(x)&&SB_SES.test(x)){var c=x.replace(new RegExp('[^'+SB_HARF+']','g'),'');if(!(c.length>2&&SB_RE_KAR.test(c)))iyi+=x.length;}
      else if(SB_RE_N.test(x)||SB_RE_K.test(x)||SB_RE_B.test(x)||SB_RE_T.test(x)||SB_RE_A.test(x))iyi+=x.length;});});
    return top?iyi/top:0;
  }
  /* Taranıp üstüne OCR metni eklenmiş PDF (Adobe Scan, tarama uygulamaları): satır yükseklikleri harf kutusundan gelir ve satırdan satıra oynar;
     dijital PDF'te gövde satırlarının ~%97'si aynı yükseklikte, böyle sayfalarda %10–55. Oynaksa gövde yüksekliği sabitlenir ki
     sıradan satırlar başlık/dipnot sanılmasın (başlıklar numaralarından tanınır). */
  function sbYukseklikDuzelt(satir){
    var hs=satir.filter(function(l){return l.t&&l.t.length>=40&&l.h>0;}).map(function(l){return l.h;}).sort(function(a,b){return a-b;});
    if(hs.length<5)return satir;
    var med=hs[hs.length>>1],es=hs.filter(function(h){return Math.abs(h-med)/med<.03;}).length/hs.length;
    /* düzgün sayfa: oranları koruyarak gövdeyi 10'a ölçekle (taranmış kitapta bir sayfa düzgün çıkarsa ötekilerle aynı ölçekte kalsın) */
    if(es>=.6){satir.forEach(function(l){if(l.h>0)l.h=+(10*l.h/med).toFixed(2);});return satir;}
    satir.forEach(function(l){if(!(l.h>0))return;var o=l.h/med,kel=String(l.t).split(/\s+/).length;
      var buyuk=o>=1.6&&kel<=6&&!/[-–,]$/.test(l.t);l.h=+(10*(buyuk||o<=.72?o:1)).toFixed(2);});
    satir.ocrKatman=true;
    return satir;
  }
  /* OCR katmanı satır sonu tirelerini atar ("ara" + "sındaki"). Belgenin kendi kelime dağarcığına bakarak birleştirir:
     birleşik hâli belgede geçiyorsa ya da iki parça da tek başına hiç geçmiyorsa. */
  /* kısa notlarda sözcük dağarcığı küçük: sık geçen tam sözcükler hece parçası sanılıp birleştirilmesin ("olarak yer" -> "olarakyer") */
  var SB_SIK={};('olarak olan olanlar olup olur olması olmak olmadan olmayan yer yeri yerde ile ve veya için gibi bir bu şu da de ki ise kadar daha çok en her hiç ancak ama fakat yani sonra önce göre karşı değil var yok kendi kendisi kişi kişiler hak haklar hakkı dava davayı karar kararı kanun yolu süre gün yıl ay iki üç tek başka aynı diğer tüm bütün ayrıca halde hallerde durumda sorumlu tarafından üzere arasında içinde dışında yapılır yapılabilir yapılan edilir edilen etmek eden mümkün gerekli gerekir şekilde biçimde tarih tarihi madde maddesi').split(' ').forEach(function(w){SB_SIK[w]=1;});
  function sbHeceBirlestir(sayfalar){
    function k(w){return String(w).toLocaleLowerCase('tr').replace(/[^a-zçğıöşüâîû]/g,'');}
    var say={},R=/^[a-zçğıöşüâîû]/;
    sayfalar.forEach(function(s){if(!s.ocrKatman)return;s.forEach(function(l){var w=String(l.t).split(/\s+/);
      for(var i=1;i<w.length-1;i++){var x=k(w[i]);if(x)say[x]=(say[x]||0)+1;}});});
    function var_(x){return (say[x]||0)>0;}
    var n=0;
    sayfalar.forEach(function(s){
      if(!s.ocrKatman)return;
      for(var i=0;i+1<s.length;i++){
        var a=s[i],b=s[i+1];
        var mA=/(^|\s)([A-Za-zÇĞİÖŞÜçğıöşüâîû]{2,})$/.exec(a.t),mB=/^([a-zçğıöşüâîû]+)([^\s]*)(\s|$)/.exec(b.t);
        if(!mA||!mB||!R.test(b.t))continue;
        var pa=k(mA[2]),pb=k(mB[1]),bir=pa+pb;
        if(pa.length+pb.length<5)continue;
        if(var_(bir)||(!var_(pa)&&!var_(pb)&&!SB_SIK[pa]&&!SB_SIK[pb]&&pb.length>=2&&(pa.length<=4||pb.length<=4))){
          a.t=a.t.slice(0,a.t.length-mA[2].length).replace(/\s+$/,'');
          b.t=mA[2]+b.t;n++;
          if(!a.t){s.splice(i,1);i--;}
        }
      }
    });
    return n;
  }
  /* OCR satırları -> PDF.js textContent öğeleri (pdfjsSatirlar ile aynı satır kurucudan geçsin diye; birim: PDF noktası, y aşağıdan).
     Gürültü satırları (kalitesi düşük, tek-iki karakterlik kırıntılar) atılır; gövde satırlarının yüksekliği sayfa ortancasına oturtulur
     (OCR kutu yüksekliği harf biçimine göre oynar; aksi halde sıradan satırlar başlık/dipnot sanılır). */
  /* iki sütunlu fotoğraf/şema sayfası: satırlar yalnız yüksekliğe göre dizilirse iki sütunun satırları iç içe geçer
     ("…karar verir. bulunan hallerde mülki amirin…"). Sütun boşluğu bulunursa: sayfayı kesen satırlarla bantlara ayır,
     her bantta önce sol sütun, sonra sağ sütun okunur. Boşluk yoksa eski sıra (yukarıdan aşağı) korunur. */
  function sbSutunSirala(L){
    L=L.slice().sort(function(a,b){return a.y0-b.y0;});
    if(L.length<10)return L;
    var x0=1e9,x1=-1e9;L.forEach(function(a){x0=Math.min(x0,a.x);x1=Math.max(x1,a.x2);});
    var W=x1-x0;if(W<=0)return L;
    var en=null;
    for(var f=.3;f<=.7001;f+=.01){
      var xs=x0+W*f,sol=0,sag=0,kes=0;
      L.forEach(function(a){if(a.x2<=xs)sol++;else if(a.x>=xs)sag++;else kes++;});
      if(sol>=4&&sag>=4&&kes<=Math.max(2,L.length*.12)){var p=kes*3-Math.min(sol,sag);if(!en||p<en.p)en={p:p,xs:xs};}
    }
    if(!en)return L;
    var out=[],bant=[];
    var bosalt=function(){
      bant.filter(function(a){return a.x2<=en.xs;}).forEach(function(a){out.push(a);});
      bant.filter(function(a){return a.x>=en.xs;}).forEach(function(a){out.push(a);});
      bant=[];
    };
    L.forEach(function(a){if(a.x<en.xs&&a.x2>en.xs){bosalt();out.push(a);}else bant.push(a);});
    bosalt();
    return out;
  }
  function sbOcrSatirlar(satirlar,olcek,H,kaynak){
    var L=[],tumG=[];
    satirlar.forEach(function(l){(l.words||[]).forEach(function(x){if(x&&x.text&&String(x.text).trim()&&x.confidence!=null)tumG.push(x.confidence);});});
    tumG.sort(function(a,b){return a-b;});
    var guven=tumG.length?tumG[Math.floor(tumG.length/2)]:100;
    /* el yazısı ve bulanık fotoğraf: OCR Türkçeye benzeyen anlamsız sözcükler üretir, kalite ölçüsü bunu ayırt edemez;
       Tesseract sözcük güveninin ortancası ayırır (basılı sayfa 84–96, el yazısı ~31, bulanık ~25) */
    /* ML Kit güveni farklı ölçeklenir (basılıda 85–100); el yazısı/bulanıkta belirgin düşer: daha gevşek eşik, kalite süzgeci ayrıca çalışır */
    if(guven<(kaynak==='ml'?50:60)){var bos=[];bos.guven=guven;return bos;}
    satirlar.forEach(function(l){
      var ws=(l.words||[]).filter(function(x){return x&&x.text&&x.bbox&&String(x.text).trim()&&(x.confidence==null||x.confidence>=30);});if(!ws.length)return;
      ws.sort(function(a,b){return a.bbox.x0-b.bbox.x0;});
      var t=ws.map(function(x){return String(x.text).trim();}).join(' ');
      if(t.replace(/\s+/g,'').length<3)return;
      if(sbKalite([{t:t}])<.7)return;
      var gs=ws.map(function(x){return x.confidence==null?100:x.confidence;}).sort(function(a,b){return a-b;});if(gs[Math.floor(gs.length/2)]<(kaynak==='ml'?40:50))return;
      var y0=1e9,y1=-1e9;ws.forEach(function(x){y0=Math.min(y0,x.bbox.y0);y1=Math.max(y1,x.bbox.y1);});
      L.push({t:t,y0:y0,y1:y1,yuk:y1-y0,x:ws[0].bbox.x0,x2:ws[ws.length-1].bbox.x1});
    });
    L=L.filter(function(a){return !((a.y1<H*.075||a.y0>H*.95)&&a.t.length<=60);});   // kitap fotoğrafında üst/alt bilgi (sayfa no, bölüm adı)
    if(!L.length){var b0=[];b0.guven=guven;return b0;}
    var hs=L.map(function(a){return a.yuk;}).sort(function(a,b){return a-b;}),med=hs[Math.floor(hs.length/2)]||1;
    L=sbSutunSirala(L);
    var out=L.map(function(a){
      var o=a.yuk/med,kel=a.t.split(' ').length,
        buyuk=o>=1.6&&kel<=6&&!/[-–,]$/.test(a.t),       // fotoğrafta kutu yüksekliği eğimle şişer: yalnız çok belirgin büyük kısa satır büyük kalır; başlıklar numaralarından tanınır
        yuk=10*(buyuk||o<=.72?o:1);                       // gövde her sayfada 10 nk (fotoğrafların yakınlığı sayfadan sayfaya değişir); büyük/küçük oranıyla
      return {t:a.t,h:+yuk.toFixed(2),y:+((H-a.y1)/olcek).toFixed(2),x:+(a.x/olcek).toFixed(2),x2:+(a.x2/olcek).toFixed(2)};
    });
    return out;
  }
  /* fotoğraf/taranmış sayfa: sayfayı çiz, Tesseract (tur) ile oku, sözcükleri PDF.js öğelerine çevirip aynı satır kurucudan geçir */
  /* Android uygulamasında cihaz içi ML Kit metin tanıma (MetinTanima eklentisi): Tesseract'tan çok daha hızlı, internetsiz */
  var sbMlk;
  function sbMlKit(){
    if(sbMlk!==undefined)return sbMlk;sbMlk=null;
    try{var C=window.Capacitor;
      if(C&&C.isNativePlatform&&C.isNativePlatform()){
        var p=null;try{if(C.registerPlugin)p=C.registerPlugin('MetinTanima');}catch(e1){}
        if(!p&&C.Plugins)p=C.Plugins.MetinTanima;
        if(p&&typeof p.oku==='function')sbMlk=p;
      }
    }catch(e){sbMlk=null;}
    return sbMlk;
  }
  /* ML Kit çıktısı -> Tesseract satır biçimi (sbOcrSatirlar aynı kalır) */
  function sbMlSatirlar(r){
    return ((r&&r.satirlar)||[]).map(function(l){
      var ws=(l.w&&l.w.length?l.w:[{t:l.t,x0:l.x0,y0:l.y0,x1:l.x1,y1:l.y1,g:l.g}]).filter(function(x){return x&&x.t&&x.x1!=null;});
      return {words:ws.map(function(x){return {text:x.t,bbox:{x0:x.x0,y0:x.y0,x1:x.x1,y1:x.y1},confidence:x.g==null?null:x.g};})};
    });
  }
  /* ---------- kalemle altı çizili satırlar (taranmış/fotoğraf kitap) ----------
     Çizgi: koyu piksellerde (ışık <200) en az ~%2,8 genişlik süren, ince (≤12 px/1075 px) yatay koşu. Dalgalı kalem çizgisi için
     dikeyde 1–2 px genişletilir. Ölçüler resim genişliğine göre (1075 px ≈ 150 dpi kitap sayfası) ölçeklenir. */
  function sbCizgiBul(d,W,H){
    var s=W/1075,vd=Math.max(1,Math.round(1.1*s)),K=Math.round(30*s),HM=12*s,i,x,y;
    var k=new Uint8Array(W*H);
    for(i=0;i<W*H;i++){var o=i*4;if(d[o]*299+d[o+1]*587+d[o+2]*114<200000)k[i]=1;}
    var g=new Uint8Array(W*H);   // dikey genişletme
    for(y=0;y<H;y++){var y0=Math.max(0,y-vd),y1=Math.min(H-1,y+vd);for(x=0;x<W;x++){for(var yy=y0;yy<=y1;yy++){if(k[yy*W+x]){g[y*W+x]=1;break;}}}}
    k=null;
    var kos=[];   // her satırda ≥K uzun koşular
    for(y=0;y<H;y++){var r=y*W;x=0;while(x<W){if(g[r+x]){var a=x;while(x<W&&g[r+x])x++;if(x-a>=K)kos.push({y:y,a:a,b:x});}else x++;}}
    g=null;
    // komşu satırlardaki üst üste binen koşuları birleştir (bileşen)
    var acik=[],seg=[];
    kos.forEach(function(q){
      var es=null;
      for(var j=0;j<acik.length;j++){var c=acik[j];if(c.y1>=q.y-1&&q.a<c.x1&&q.b>c.x0){es=c;break;}}
      if(es){es.y1=q.y;es.x0=Math.min(es.x0,q.a);es.x1=Math.max(es.x1,q.b);}else{es={x0:q.a,x1:q.b,y0:q.y,y1:q.y};acik.push(es);seg.push(es);}
      if(acik.length>60)acik=acik.filter(function(c){return c.y1>=q.y-2;});
    });
    return seg.filter(function(c){return c.y1-c.y0+1<=HM;});
  }
  /* satırlar: [{t,x0,x1,y0,y1}] (resim pikseli) → altı çizili satırların metni */
  function sbCizgiSatir(seg,L){
    if(!seg.length||!L.length)return [];
    var hs=L.map(function(l){return l.y1-l.y0;}).sort(function(a,b){return a-b;}),mh=hs[hs.length>>1]||10,out=[];
    L.forEach(function(l){
      var w=l.x1-l.x0;if(w<=0)return;
      var ba=l.y1-.35*mh,bs=l.y1+.85*mh,ar=[];
      seg.forEach(function(c){var cy=(c.y0+c.y1)/2;if(cy<ba||cy>bs)return;var a=Math.max(c.x0,l.x0),b=Math.min(c.x1,l.x1);if(b>a)ar.push([a,b]);});
      if(!ar.length)return;
      ar.sort(function(p,q){return p[0]-q[0];});var top=0,ca=ar[0][0],cb=ar[0][1];
      for(var i=1;i<ar.length;i++){if(ar[i][0]<=cb)cb=Math.max(cb,ar[i][1]);else{top+=cb-ca;ca=ar[i][0];cb=ar[i][1];}}
      top+=cb-ca;
      if(top/w>=.3)out.push(l.t);
    });
    return out;
  }
  function sbKelimeSatir(satirlar){   // OCR satırları (Tesseract/ML Kit biçimi) → {t,x0,x1,y0,y1}
    var L=[];
    (satirlar||[]).forEach(function(l){var ws=(l.words||[]).filter(function(x){return x&&x.text&&x.bbox&&String(x.text).trim();});if(!ws.length)return;
      var o={t:ws.map(function(x){return String(x.text).trim();}).join(' '),x0:1e9,x1:-1e9,y0:1e9,y1:-1e9};
      ws.forEach(function(x){o.x0=Math.min(o.x0,x.bbox.x0);o.x1=Math.max(o.x1,x.bbox.x1);o.y0=Math.min(o.y0,x.bbox.y0);o.y1=Math.max(o.y1,x.bbox.y1);});L.push(o);});
    return L;
  }
  /* metin katmanı kullanılan taranmış sayfa: sayfayı ~1400 px çizip çizgileri bul, PDF satırlarıyla eşle */
  async function sbCizgiKatman(pg,satir){
    var v1=pg.getViewport({scale:1}),sc=Math.min(2.5,1400/Math.max(1,v1.width)),vp=pg.getViewport({scale:sc});
    var c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
    var cx=c.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
    await pg.render({canvasContext:cx,viewport:vp}).promise;
    var seg=sbCizgiBul(cx.getImageData(0,0,c.width,c.height).data,c.width,c.height);c.width=c.height=0;
    if(!seg.length)return [];
    var ys=satir.map(function(l){return l.y;}).sort(function(a,b){return b-a;}),dy=[];
    for(var i=1;i<ys.length;i++){var f=ys[i-1]-ys[i];if(f>2)dy.push(f);}
    dy.sort(function(a,b){return a-b;});var ara=(dy[dy.length>>1]||12)*sc;
    var L=satir.filter(function(l){return l.t;}).map(function(l){var tb=(v1.height-l.y)*sc;return {t:l.t,x0:l.x*sc,x1:(l.x2||l.x)*sc,y0:tb-.6*ara,y1:tb+.15*ara};});
    return sbCizgiSatir(seg,L);
  }
  async function sbBuyukResim(pg,lib){
    try{var ol=await pg.getOperatorList(),O=lib.OPS||{};for(var i=0;i<ol.fnArray.length;i++){var fn=ol.fnArray[i];if(fn===O.paintImageXObject||fn===O.paintJpegXObject||fn===O.paintInlineImageXObject){var ar=ol.argsArray[i]||[],iw=+ar[1]||0,ih=+ar[2]||0,iv=ar[0]&&typeof ar[0]==='object'?ar[0]:null;if(iv){iw=iv.width||iw;ih=iv.height||ih;}if(iw*ih>=900000)return true;}}}catch(e){}
    return false;
  }
  var SB_ML_HATA='';
  async function sbOcrSayfa(pdf,no,oz){
    var ml=sbMlKit();
    if(ml){
      try{
        var pg=await pdf.getPage(no),u1=pg.getViewport({scale:1});
        var ol=Math.min(3,2000/Math.max(1,u1.width)),vpm=pg.getViewport({scale:ol});
        var cm=document.createElement('canvas');cm.width=Math.floor(vpm.width);cm.height=Math.floor(vpm.height);
        var cx=cm.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cm.width,cm.height);
        await pg.render({canvasContext:cx,viewport:vpm}).promise;pg.cleanup();
        var HM=cm.height,veri=cm.toDataURL('image/jpeg',.9),czs=[];
        try{czs=sbCizgiBul(cx.getImageData(0,0,cm.width,cm.height).data,cm.width,cm.height);}catch(e){}
        cm.width=cm.height=0;
        var rm=await ml.oku({resim:veri}),mls=sbMlSatirlar(rm);
        var sm=sbOcrSatirlar(mls,ol,HM,'ml'),sy=0;sm.w=u1.width;sm.h=u1.height;
        sm.forEach(function(l){sy+=sbPuan(l.t);});
        var cz=[];try{cz=sbCizgiSatir(czs,sbKelimeSatir(mls));}catch(e){}
        return {s:sm,say:sy,k:sy>=40?sbKalite(sm):0,ml:true,cz:cz,ham:mls.length,guven:sm.guven};
      }catch(e){SB_ML_HATA=String((e&&e.message)||e||'bilinmiyor').slice(0,120);/* eklenti hata verirse Tesseract'a düş */}
    }
    var w=await ocrIsci();
    var page=await pdf.getPage(no),v1=page.getViewport({scale:1});
    var olcek=Math.min(3,1800/Math.max(1,v1.width)),vp=page.getViewport({scale:olcek});
    var c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
    var ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;page.cleanup();
    try{arkaDuzelt(c);}catch(e){}
    var czs=[];try{czs=sbCizgiBul(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);}catch(e){}
    var r=await w.recognize(c),d=r&&r.data,H=c.height;
    c.width=c.height=0;
    var satirlar=(d&&d.lines)||[];
    if(!satirlar.length&&d&&d.blocks)d.blocks.forEach(function(bl){(bl.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){satirlar.push(l);});});});
    var s=sbOcrSatirlar(satirlar,olcek,H),say=0;s.w=v1.width;s.h=v1.height;
    s.forEach(function(l){say+=sbPuan(l.t);});
    var cz=[];try{cz=sbCizgiSatir(czs,sbKelimeSatir(satirlar));}catch(e){}
    return {s:s,say:say,k:say>=40?sbKalite(s):0,cz:cz};
  }
  var SB_GORSEL_TAVAN=500,SB_RESIM_TAVAN=60,SB_GORSEL={id:null,l:[]};
  // sayfanın bir bölgesini kaynağın kendisinden resim olarak keser (2x, en çok 1400 px genişlik, JPEG)
  async function sbBolgeResim(pg,B,ph){
    var pay=4,gw=B.x1-B.x0+2*pay,gh=B.y1-B.y0+2*pay,o=Math.min(2.4,1400/gw);
    var c=document.createElement('canvas');c.width=Math.ceil(gw*o);c.height=Math.ceil(gh*o);
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    await pg.render({canvasContext:x,viewport:pg.getViewport({scale:o}),transform:[1,0,0,1,-(B.x0-pay)*o,-(ph-B.y1-pay)*o]}).promise;
    var u=c.toDataURL('image/jpeg',.86);c.width=c.height=0;return u.length>40?u:null;
  }
  async function sbGorselYukle(){
    var m=SB&&SB.m;if(!m||!m.sablon)return [];
    if(SB_GORSEL.id===m.id+'|'+m.sablon.tarih)return SB_GORSEL.l;
    var l=[];
    if((m.sablon.veri||{}).gorselSay){try{var r=await idbAc().then(function(db){return istek(db.transaction('veri','readonly').objectStore('veri').get(m.id+'#odak'));});l=(r&&r.gorsel)||[];}catch(e){l=[];}}
    SB_GORSEL={id:m.id+'|'+m.sablon.tarih,l:l};return l;
  }
  async function sbCikar(m){
    if(!sbAcikMi()||SB.m!==m)sbPanelAc(m);
    var S=SB, onceki=m.sablon||null;
    sbMesaj('<b>Odak Okuma hazırlanıyor</b><span id="sb-ilk">Hazırlanıyor…</span><div class="sb-bar"><i id="sb-bar-i"></i></div>',true);
    var oz,lib,pdf,i;
    var ilerle=function(t,p){if(SB!==S)return;var e=$('sb-ilk'),b=$('sb-bar-i');if(e)e.textContent=t;if(b)b.style.width=Math.round(p*100)+'%';};
    try{oz=await sbYukle();lib=await pdfjsYukle();}
    catch(e){if(SB===S)sbMesaj('<b>Odak Okuma yüklenemedi</b>İnternete bağlanıp tekrar dene.');return;}
    try{
      var blob=await blobOku(m.id);
      if(SB!==S)return;
      if(!blob){sbMesaj('<b>Dosya bulunamadı</b>');return;}
      var data=new Uint8Array(await blob.arrayBuffer());
      var gorev=lib.getDocument({data:data,wasmUrl:'./',isEvalSupported:false,enableScripting:false});
      S.gorev=gorev;
      gorev.onPassword=function(cb,neden){
        var p=prompt(neden===2?'Parola yanlış. Tekrar dene:':'Bu PDF şifreli. Parolayı gir:');
        if(p===null){try{gorev.destroy();}catch(e){}return;}
        cb(p);
      };
      pdf=await gorev.promise;
    }catch(e){if(SB===S)sbMesaj('<b>PDF okunamadı</b>Dosya şifreli ya da bozuk olabilir.');return;}
    var gorsel=[],fosfor=[],semaSay=0,cizgi=[],CZ={bak:0,bul:0};
    var n=pdf.numPages, sayfalar=[], metinli=0, tarama=0, ocrSay=0, okunamayan=0, kuyruk=[], eski={}, motorOk=false, ocrHam=0, ocrGuven=null;
    try{
      for(i=1;i<=n;i++){
        if(SB!==S){try{pdf.destroy();}catch(e){}return;}
        ilerle('Sayfa '+i+'/'+n+' okunuyor…',i/n*.45);
        var pg=await pdf.getPage(i), tc=await pg.getTextContent();
        var satir=sbYukseklikDuzelt(oz.pdfjsSatirlar(tc.items)), say=0;
        try{var vp=pg.getViewport({scale:1});satir.w=vp.width;satir.h=vp.height;}catch(e){}
        satir.forEach(function(l){say+=sbPuan(l.t);});
        var kal=say>=40?sbKalite(satir):0;
        // metin katmanı yok ya da bozuk (fotoğraf + kötü tarama uygulaması OCR'ı): sayfa sonra yeniden okunur
        // tarama + OCR katmanı (Adobe Scan vb.): katman kelime kelime "iyi" görünse de satır sırası bozuk olabiliyor; ML Kit varsa
        // kusursuz olmayan (<%97) ve sayfayı kaplayan resim içeren sayfalar yeniden okunur, daha iyi sonuç verirse o kullanılır
        var mlYeniden=false;
        if(say>=40&&kal>=SB_KALITE&&kal<.97&&sbMlKit()){try{var ol=await pg.getOperatorList(),O=lib.OPS||{};for(var oi=0;oi<ol.fnArray.length;oi++){var fn=ol.fnArray[oi];if(fn===O.paintImageXObject||fn===O.paintJpegXObject||fn===O.paintInlineImageXObject){var ar=ol.argsArray[oi]||[],iw=+ar[1]||0,ih=+ar[2]||0,iv=ar[0]&&typeof ar[0]==='object'?ar[0]:null;if(iv){iw=iv.width||iw;ih=iv.height||ih;}if(iw*ih>=900000){mlYeniden=true;break;}}}}catch(e){}}
        if(say>=40&&kal>=SB_KALITE&&!mlYeniden){
          // çizimli tablo ve uyarı kutuları: kaynaktan birebir resim olarak alınır; tablonun metni cümle seçimine girmez (karışık okunur)
          if(oz.tabloBolgeleri&&gorsel.length<SB_GORSEL_TAVAN){try{
            var olT=await pg.getOperatorList(),bol=oz.tabloBolgeleri(olT,lib.OPS||{},satir.w||595,satir.h||842,satir);
            // fosforlu kalem vurgusu: işaretli satırlar seçimde ek puan alır (öğretim üyesinin/okurun vurgusu)
            if(oz.vurguMetinleri){var vmT=oz.vurguMetinleri(olT,lib.OPS||{},satir);if(vmT.length)fosfor.push({s:i,t:vmT.join(' ')});}
            // slayt sayfasında (yatay) başlık şeritleri/çerçeveler uyarı kutusu sanılmasın
            if((satir.w||595)/(satir.h||842)>=1.3)bol=bol.filter(function(x){return x.tur!=='kutu';});
            for(var bi=0;bi<bol.length&&gorsel.length<SB_GORSEL_TAVAN;bi++){
              var TB=bol[bi],ph=satir.h||842;
              if(TB.tur==="tablo"&&(TB.y1-TB.y0>ph*(TB.sema?.8:.62)||TB.satir>(TB.sema?70:32)))continue;   // sayfa boyu metin kabı: metin olarak kalsın
              if(TB.tur==="kutu"&&TB.satir>8)continue;
              if(TB.tur==="tablo"&&gorsel.filter(function(g){return g.src;}).length>=SB_RESIM_TAVAN)continue;
              // uyarı kutusu resim olmaz (kitapta yüzlerce olabilir): metni saklanır, özete giren cümlesi kutunun tamamıyla gösterilir
              var src=TB.tur==="tablo"?await sbBolgeResim(pg,TB,ph):null;if(TB.tur==="tablo"&&!src)continue;
              var icT=satir.filter(function(l){var x=(l.x+(l.x2||l.x))/2;return l.y>=TB.y0-1&&l.y<=TB.y1+1&&x>=TB.x0&&x<=TB.x1;});
              gorsel.push({s:i,tur:TB.tur,sema:TB.sema?1:undefined,yo:+(1-TB.y1/ph).toFixed(3),gm:+((TB.x1-TB.x0+8)*.3528).toFixed(1),hm:+((TB.y1-TB.y0+8)*.3528).toFixed(1),src:src||undefined,metin:icT.map(function(l){return l.t;}).join(' ').slice(0,600)});
              if(TB.tur==="tablo"){var icS=icT,w0=satir.w,h0=satir.h;satir=satir.filter(function(l){return icS.indexOf(l)<0;});satir.w=w0;satir.h=h0;}
            }
          }catch(e){}}
          metinli++;sayfalar.push(satir);
          // taranmış kitap: kalemle altı çizili satırlar (ilk 3 taranmış sayfada hiç çizgi yoksa gerisine bakılmaz)
          if((CZ.bak<3||CZ.bul)&&await sbBuyukResim(pg,lib)){CZ.bak++;try{var czT=await sbCizgiKatman(pg,satir);if(czT.length){CZ.bul++;czT.forEach(function(t){cizgi.push({s:i,t:t});});}}catch(e){}}
        }
        else{kuyruk.push(i);eski[i]={s:satir,k:kal,say:say};sayfalar.push([]);}
        pg.cleanup();
        await sbBekle();
      }
      if(kuyruk.length){
        var ilkOcr=!window.Tesseract&&!sbMlKit();SB_ML_HATA='';
        for(var q=0;q<kuyruk.length;q++){
          if(SB!==S){try{pdf.destroy();}catch(e){}return;}
          var no=kuyruk[q],E=eski[no],oc=null;
          ilerle((ilkOcr&&!q&&!sbMlKit()?'Okuma motoru indiriliyor… ':'')+'Fotoğraf sayfası okunuyor '+(q+1)+'/'+kuyruk.length+' (s.'+no+')',.45+.3*q/kuyruk.length);
          try{oc=await sbOcrSayfa(pdf,no,oz);}catch(e){oc=null;if(!q&&!window.Tesseract&&!sbMlKit())break;}   // motor inmediyse (çevrimdışı) kalan sayfaları deneme
          if(oc){motorOk=true;ocrHam+=oc.ham||0;if(oc.guven!=null)ocrGuven=ocrGuven==null?oc.guven:Math.max(ocrGuven,oc.guven);}
          var ok_=oc&&oc.say>=40?oc.k:0;
          if(oc&&oc.cz&&oc.cz.length)oc.cz.forEach(function(t){cizgi.push({s:no,t:t});});
          if(oc&&oc.say>=40&&ok_>=Math.max(.6,E.k)){sayfalar[no-1]=oc.s;ocrSay++;metinli++;}
          else if(E.say>=40&&E.k>=.6){sayfalar[no-1]=E.s;metinli++;}
          else{okunamayan++;if(E.say<40)tarama++;}
          await sbBekle();
        }
        // OCR hiç çalışamadıysa: makul kalitedeki eski katmanları yine de kullan
        for(var r2=0;r2<kuyruk.length;r2++){var nn=kuyruk[r2],EE=eski[nn];if(!sayfalar[nn-1].length&&EE.say>=40&&EE.k>=.6&&!ocrSay){sayfalar[nn-1]=EE.s;metinli++;}}
      }
      // sayfanın tamamı şema/kavram haritası (fotoğraflanmış ders şeması): cümleye bölünürse anlamsız parçalar çıkar, sayfa resim olarak alınır
      if(oz.semaSayfasiMi){
        for(var si=0;si<sayfalar.length;si++){
          var SP=sayfalar[si];if(!SP||!SP.length||!oz.semaSayfasiMi(SP,SP.w))continue;
          if(gorsel.filter(function(g){return g.src;}).length>=SB_RESIM_TAVAN)break;
          try{
            var pgS=await pdf.getPage(si+1),vpS=pgS.getViewport({scale:1}),srcS=await sbBolgeResim(pgS,{x0:0,y0:0,x1:vpS.width,y1:vpS.height},vpS.height);
            if(srcS){gorsel.push({s:si+1,tur:'tablo',sema:1,tam:1,yo:0,gm:+(vpS.width*.3528).toFixed(1),hm:+(vpS.height*.3528).toFixed(1),src:srcS,metin:''});sayfalar[si]=[];metinli--;semaSay++;}
            pgS.cleanup();
          }catch(e){}
        }
      }
    }catch(e){try{pdf.destroy();}catch(x){}if(SB===S)sbMesaj('<b>PDF okunamadı</b>Okuma sırasında bir sorun çıktı. Tekrar dene.');return;}
    try{pdf.destroy();}catch(e){}
    if(SB!==S)return;
    if(!metinli&&!semaSay){
      // motor çalıştıysa (ML Kit dahil) sorun indirme değil sayfanın kendisidir; ayrıntı satırı sebebi ayırt ettirir
      var ayr=[];if(kuyruk.length&&motorOk&&sbMlKit())ayr.push(ocrHam+' satır bulundu'+(ocrGuven!=null?', okuma güveni en çok %'+Math.round(ocrGuven):''));
      if(SB_ML_HATA)ayr.push('cihaz içi okuma hatası: '+esc(SB_ML_HATA));
      ayr=ayr.length?'<br><small>Ayrıntı: '+ayr.join(' · ')+'</small>':'';
      sbMesaj((kuyruk.length&&!motorOk&&!window.Tesseract?'<b>Okuma motoru indirilemedi</b>Bu notun sayfaları fotoğraf. Fotoğrafları okumak için gereken motor ilk kullanımda internetten bir kez iner (~5 MB). İnternete bağlanıp tekrar dene.':'<b>Sayfalar okunamadı</b>Fotoğraflar çok bulanık ya da el yazısı olabilir. Sayfaları düz, tam karşıdan ve iyi ışıkta yeniden çekip dene.')+ayr);
      return;
    }
    var r,rk,ru;
    if(!metinli){var bosR={mod:'ozet',ozet:[],tanimlar:[],sartlar:[],istisnalar:[],atiflar:[],kanunlar:[],kararlar:[],gorusler:[],ornekler:[],sinavNotlari:[],ekBilgi:[],tablolar:[]};r=rk=ru=bosR;}
    else try{
      // aşamalar: sayfa okuma %0-45, fotoğraf okuma %45-75, özetler %75-97 (ayrı iş parçacığında: arayüz donmaz, çubuk akıcı ilerler)
      var b0=kuyruk.length?.75:.5;
      ilerle('Metin düzenleniyor…',b0);await sbBoya();
      try{sbHeceBirlestir(sayfalar);}catch(e){}
      var vurgu=gorsel.filter(function(g){return g.tur==='kutu'&&g.metin;}).map(function(g){return {s:g.s,t:g.metin};}).concat(fosfor);
      var sonuc=null;
      if(window.Worker){
        try{
          sonuc=await new Promise(function(ok,hata){
            var w=new Worker('ozet-isci.js'),ad=['Orta','Kısa','Uzun'],bar=$('sb-bar-i'),tahmin=Math.max(2,Math.min(40,n*.12));
            S.isci=w;
            if(bar){bar.style.transition='width '+tahmin+'s cubic-bezier(.2,.6,.4,1)';bar.style.width=Math.round((b0+(1-b0)*.92)*100)+'%';}
            var e0=$('sb-ilk');if(e0)e0.textContent='Önemli cümleler seçiliyor (Orta, Kısa, Uzun)…';
            w.onmessage=function(ev){var d=ev.data||{};
              if(d.tur==='adim'){var e1=$('sb-ilk');if(e1&&d.i<2)e1.textContent=ad[d.i]+' hazır · '+ad[d.i+1]+' hazırlanıyor…';}
              else if(d.tur==='bitti'){w.terminate();ok(d.sonuc);}
              else if(d.tur==='hata'){w.terminate();hata(new Error(d.mesaj));}};
            w.onerror=function(er){w.terminate();hata(er);};
            w.postMessage({sayfalar:JSON.parse(JSON.stringify(sayfalar)),ad:m.ad,oranlar:[.2,.1,.3],vurgu:vurgu,cizgi:cizgi,boyut:sayfalar.map(function(p){return p&&p.w?{w:p.w,h:p.h}:null;})});   // dizinin w/h alanları JSON'da kaybolur (slayt tespiti için gerekli)
          });
        }catch(e){sonuc=null;}
        var bar2=$('sb-bar-i');if(bar2)bar2.style.transition='';
      }
      if(SB!==S)return;
      if(sonuc){r=sonuc['0.2'];rk=sonuc['0.1'];ru=sonuc['0.3'];}
      else{
        ilerle('Orta özet çıkarılıyor…',b0+(1-b0)*.12);await sbBoya();
        r=oz.sablon(sayfalar,{oran:.2,ad:m.ad,vurgu:vurgu,cizgi:cizgi});
        ilerle('Kısa özet çıkarılıyor…',b0+(1-b0)*.42);await sbBoya();
        rk=oz.sablon(sayfalar,{oran:.1,ad:m.ad,vurgu:vurgu,cizgi:cizgi});
        ilerle('Uzun özet çıkarılıyor…',b0+(1-b0)*.68);await sbBoya();
        ru=oz.sablon(sayfalar,{oran:.3,ad:m.ad,vurgu:vurgu,cizgi:cizgi});
      }
      ilerle('Kanun maddeleri denetleniyor…',b0+(1-b0)*.95);await sbBoya();
      await sbAtifDogrula(oz,r);
    }catch(e){if(SB===S)sbMesaj('<b>Odak Okuma hazırlanamadı</b>Bu PDF’in metni beklenmedik bir biçimde. Başka bir notla dene.');return;}
    if(SB!==S)return;
    var sade=function(l,al){return (l||[]).map(function(o){var y={};al.forEach(function(a){if(o[a]!==undefined&&o[a]!==null&&o[a]!=='')y[a]=o[a];});return y;});};
    var oz3=function(l){return sade(l,['t','sayfa','baslik','maddeler','daha']);};
    var veri={
      mod:r.mod==='iskelet'?'iskelet':(r.mod==='sunum'?'sunum':'ozet'),
      baslik:r.baslik||'',altBaslik:r.altBaslik||'',dosya:sbTemizAd(m.ad),
      sinavNotlari:sade(r.sinavNotlari,['t','sayfa','baslik','maddeler']),
      ekBilgi:sade(r.ekBilgi,['t','sayfa','baslik','maddeler','ad']),
      tablolar:sade((r.semalar||[]).map(function(x){return {baslik:x.baslik,sayfa:x.sayfa,sutunlar:x.sutunlar,satirlar:x.satirlar,sema:true};}).concat(r.tablolar||[]),['baslik','sayfa','sutunlar','satirlar','sema']),
      testler:sade(r.testler,['t','secenekler','sayfa','no','deneme','cevap','aciklama']),
      klasikSorular:sade(r.klasikSorular,['t','no','puan','deneme','sayfa','cevapNoktalari']),
      ozet:{k:oz3(rk.ozet),o:oz3(r.ozet),u:oz3(ru.ozet)},
      tanimlar:sade(r.tanimlar,['t','sayfa','baslik','terim','p','baglam']),
      sartlar:(r.sartlar||[]).map(function(o){return {t:o.t,sayfa:o.sayfa,p:o.p,baglam:o.baglam,maddeler:(o.maddeler||[]).slice(0,10)};}),
      istisnalar:sade(r.istisnalar,['t','sayfa','guc','p','baglam']),
      atiflar:sade(r.atiflar,['t','kanun','madde','fikra','sayfa','sayfalar','adet','kanunAd','belirsiz','mulga','yok','no']),
      kanunlar:sade(r.kanunlar,['kanun','no','kisaltma']),
      kararlar:sade(r.kararlar,['t','sayfa','mahkeme','p','baglam']),
      gorusler:sade(r.gorusler,['t','sayfa','tur','p','baglam']),
      ornekler:sade(r.ornekler,['t','sayfa','baslik','p','baglam'])
    };
    if(gorsel.length){veri.gorselSay=gorsel.length;try{await islem('veri','readwrite',function(t){t.objectStore('veri').put({id:m.id+'#odak',gorsel:gorsel});});}catch(e){veri.gorselSay=0;}}
    else{try{await islem('veri','readwrite',function(t){t.objectStore('veri').delete(m.id+'#odak');});}catch(e){}}
    m.sablon={v:1,tarih:Date.now(),oran:onceki?onceki.oran:.1,kaldirilan:[],not:onceki?onceki.not:'',sayfa:n,taranmis:tarama,ocr:ocrSay,okunamayan:okunamayan,veri:veri};
    SB_GORSEL={id:m.id+'|'+m.sablon.tarih,l:gorsel};
    try{await metaYaz(m);}catch(e){bildir(hataMesaji(e),true);}
    if(SB!==S)return;
    sbCiz();
  }
  // atıflar: kanun numarasını çöz, madde sayısını/maddeyi mevzuat verisiyle doğrula (olmayan madde bağlanmaz)
  function sbNormAd(x){return String(x||'').toLocaleLowerCase('tr').replace(/[âà]/g,'a').replace(/[îı]/g,'i').replace(/[û]/g,'u').replace(/[^a-z0-9ğüşöç]+/g,' ').replace(/^ | $/g,'');}
  async function sbAtifDogrula(oz,r){
    var idx=[],say={},adNo={},i;
    try{
      if(window.LEX_MV_INDEKS)idx=await Promise.race([window.LEX_MV_INDEKS(),new Promise(function(ok){setTimeout(function(){ok([]);},4000);})]);
      else if(window.LEX_ICERIK){var j=await window.LEX_ICERIK('mevzuat/index.json');idx=(j&&j.index)||[];}
    }catch(e){idx=[];}
    idx.forEach(function(k){say[k.no]=k.madde||0;adNo[sbNormAd(k.ad)]=k.no;});
    var kanunNo=function(ad){var q=String(ad||'').replace(/\s*\(mülga kanun\)/,'');return KAN_HARITA[q]||adNo[sbNormAd(q)]||'';};
    var o1={kanunNo:kanunNo,kanunMadde:say};
    oz.atifKontrol(r.atiflar,o1);
    // madde metni var mı? (yüklü/önbellekteki kanunlar; yoksa sessizce geç)
    if(!window.LEX_MV_MADDE)return;
    var bak=[],gor={};
    r.atiflar.forEach(function(a){if(a.no&&!a.yok&&!a.mulga){var k=a.no+'|'+a.madde;if(!gor[k]&&bak.length<80){gor[k]=1;bak.push([a.no,a.madde]);}}});
    var var_={};
    await Promise.race([Promise.all(bak.map(function(b){
      return window.LEX_MV_MADDE(b[0],b[1]).then(function(x){var_[b[0]+'|'+b[1]]=x&&x.m?1:0;}).catch(function(){});
    })),new Promise(function(ok){setTimeout(ok,5000);})]);
    oz.atifKontrol(r.atiflar,{kanunNo:kanunNo,kanunMadde:say,maddeVar:function(no,n){var v=var_[no+'|'+n];return v===0?false:true;}});
  }
  // görünür öğeler
  function sbDizi(k){
    var v=SB.m.sablon.veri||{};
    var d=k==='z'?((v.ozet||{})[sbOK()]):k==='n'?v.sinavNotlari:k==='b'?v.tablolar:k==='t'?v.tanimlar:k==='s'?v.sartlar:k==='i'?v.istisnalar:k==='a'?v.atiflar:k==='d'?v.kararlar:k==='g'?v.gorusler:k==='e'?v.ornekler:k==='y'?v.ekBilgi:k==='q'?(v.testler||[]).concat(v.klasikSorular||[]):[];
    return d||[];
  }
  function sbListe(k){
    var kl=[],l=[];
    sbDizi(k).forEach(function(o){var id=sbId(k,o);if(kl.indexOf(id)<0)l.push({o:o,id:id});});
    return l;
  }
  var SB_TAVAN={k:4,o:7,u:15}, SB_TAVAN_TABLO={k:2,o:4,u:8}, SB_KISA_KAPALI=['b','t','s','i','a','d','g','e'];
  function sbOzetAnahtarlari(){
    var v=SB.m.sablon.veri||{},d=(v.ozet||{})[sbOK()]||[],kl=[],a=[];
    d.forEach(function(o){if(kl.indexOf(sbId('z',o))<0)a.push(sbNorm((o.t||'')+' '+((o.maddeler||[]).join(' '))));});
    return '|'+a.join('|')+'|';
  }
  // Ek bölümler özet uzunluğuna göre ölçeklenir: Kısa ~4, Orta ~7, Uzun ~15 en iyi öğe; Kısa/Orta'da özette zaten geçen cümle tekrarlanmaz
  function sbGorunur(k){
    var l=sbListe(k);
    if(k==='i'&&!SB.ist)l=l.filter(function(x){return (x.o.guc||0)>=2;});
    // bağlamsız cümleler (Bu durumda, Yani, Tüm bunlar…) Kısa/Orta'da ek bölümlere girmez
    if(sbOK()!=='u'&&!SB.ist&&(k==='t'||k==='s'||k==='i'||k==='d'||k==='g'||k==='e'))l=l.filter(function(x){return !x.o.baglam;});
    var a=sbOK(),sirali=!!(k==='t'||k==='s'||k==='i'||k==='d'||k==='g'||k==='e');
    if(sirali&&!SB.ist&&!(k==='t'&&sbSunum())&&a!=='u'){
      var oz=sbOzetAnahtarlari();
      l=l.filter(function(x){var kk=sbNorm(x.o.t).substr(0,60);return kk.length<25||oz.indexOf(kk)<0;});
    }
    // Kısa = tekrar kâğıdı: gövde + öne çıkan maddeler; ek bölümler kapalı başlar (başlıktaki "tümünü göster" ile açılır, dışa aktarıma girmez)
    if(a==='k'&&SB_KISA_KAPALI.indexOf(k)>=0&&!SB.tum[k]&&!(k==='i'&&SB.ist)&&!sbIskelet()&&!sbSunum()&&l.length){var b0=[];b0.kalan=l.length;return b0;}
    var tv=k==='b'?SB_TAVAN_TABLO[a]:(sirali?SB_TAVAN[a]:0);
    if(tv&&l.length>tv&&!SB.tum[k]){
      var ix=l.map(function(x,i){return {x:x,i:i,p:x.o.p||0};}).sort(function(m,n){return (n.p-m.p)||(m.i-n.i);}).slice(0,tv).sort(function(m,n){return m.i-n.i;});
      l.kalan=l.length-tv;
      var kal=l.kalan;l=ix.map(function(e){return e.x;});l.kalan=kal;
    }
    return l;
  }
  function sbIskelet(){return (SB.m.sablon.veri||{}).mod==='iskelet';}
  function sbSunum(){return (SB.m.sablon.veri||{}).mod==='sunum';}
  function sbCumleSay(t){return t?Math.max(1,String(t).split(/[.!?…]["”’)]*\s+(?=[A-ZÇĞİÖŞÜ0-9“"(])/).length):0;}
  function sbOzetSay(l){
    var n=0;
    l.forEach(function(x){var o=x.o;if(sbIskelet()){n+=sbCumleSay(o.t)+(o.maddeler?o.maddeler.length:0);}else if(sbSunum()){n+=(o.t?1:0)+(o.maddeler?o.maddeler.length:0);}else n++;});
    return n;
  }
  function sbOzetSayOran(a){
    var s=SB.m.sablon,kl=[],v=s.veri||{},l=[];
    ((v.ozet||{})[a]||[]).forEach(function(o){if(kl.indexOf(sbId('z',o))<0)l.push({o:o});});
    return sbOzetSay(l);
  }
  function sbSayfaDugme(n){return n?'<button type="button" class="sb-s" data-s="'+n+'" aria-label="Sayfa '+n+'’i aç">s. '+n+'</button>':'';}
  function sbNo(a,v){
    if(a.mulga)return '';
    if(a.no)return a.no;
    var m=/^(\d{3,4}) sayılı/.exec(a.kanun||'');if(m)return m[1];
    if(KAN_HARITA[a.kanun])return KAN_HARITA[a.kanun];
    var kl=v.kanunlar||[],i;
    for(i=0;i<kl.length;i++)if(kl[i].kisaltma&&kl[i].kisaltma===a.kanun&&kl[i].no)return kl[i].no;
    return '';
  }
  function sbKanunAd(no,a,v){
    var kl=v.kanunlar||[],i;
    if(no){for(i=0;i<kl.length;i++)if(kl[i].no===no)return kl[i].kanun;return kanAd(no)+' ('+no+' sayılı)';}
    return a.kanunAd||a.kanun||'Diğer';
  }
  function sbAtifGrup(l,v){
    var g={},sira=[];
    l.forEach(function(x){
      var no=sbNo(x.o,v),key=(no||('x:'+(x.o.kanunAd||x.o.kanun)))+(x.o.mulga?'|mulga':'');
      if(!g[key]){g[key]={no:no,ad:x.o.mulga?(x.o.kanunAd||x.o.kanun):sbKanunAd(no,x.o,v),l:[],top:0,m:{}};sira.push(key);}
      var G=g[key],md=String(x.o.madde),e=G.m[md];
      if(!e){e=G.m[md]={o:x.o,id:x.id,ids:[],madde:md,adet:0,sayfalar:[],yok:false};G.l.push(e);}
      e.ids.push(x.id);e.adet+=x.o.adet||1;if(x.o.yok)e.yok=true;
      (x.o.sayfalar&&x.o.sayfalar.length?x.o.sayfalar:[x.o.sayfa]).forEach(function(p){if(p&&e.sayfalar.indexOf(p)<0)e.sayfalar.push(p);});
      G.top+=x.o.adet||1;
    });
    sira.forEach(function(k){g[k].l.forEach(function(e){e.sayfalar.sort(function(a,b){return a-b;});});g[k].l.sort(function(a,b){return (parseInt(a.madde,10)||0)-(parseInt(b.madde,10)||0)||String(a.madde).localeCompare(String(b.madde));});});
    return sira.map(function(k){return g[k];}).sort(function(a,b){return b.top-a.top;});
  }
  var SB_ATIF_SATIR={k:4,o:8,u:999};
  function sbAtifSinirla(gr){
    var a=sbOK(),tv=SB_ATIF_SATIR[a];
    if(SB.tum.a||gr.length<=tv)return {g:gr,kalan:0};
    // kanun satırı sayısına göre: en çok atıf alan kanunlar, her biri tüm maddeleriyle
    var sec=gr.slice().sort(function(x,y){return y.top-x.top;}).slice(0,tv);
    return {g:gr.filter(function(G){return sec.indexOf(G)>=0;}),kalan:gr.length-tv};
  }
  function sbSayfaListe(sf){
    var h='',i;
    for(i=0;i<sf.length&&i<3;i++)h+=sbSayfaDugme(sf[i]);
    if(sf.length>3)h+='<span class="sb-daha-sf">+'+(sf.length-3)+'</span>';
    return h;
  }
  // Özet uygulamanın verdiği bitmiş üründür: öğe kaldırma yok (uzunluk Kısa/Orta/Uzun ile seçilir)
  var SB_X='';
  function sbAlt(o){
    var ek='';
    if(o.maddeler&&o.maddeler.length){
      ek='<ul>'+o.maddeler.map(function(t){return '<li>'+esc(t)+'</li>';}).join('');

      ek+='</ul>';
    }
    return ek;
  }
  function sbOge(k,x){
    var o=x.o,ek=sbAlt(o),on='';
    if(k==='y'&&o.ad)on='<span class="sb-etk">'+esc(o.ad)+'</span> ';
    if(k==='t'&&o.terim)on='<b class="sb-trm">'+esc(o.terim)+':</b> ';
    return '<div class="sb-it"><div class="sb-t">'+on+(o.t?esc(o.t):'')+ek+'</div>'+sbSayfaDugme(o.sayfa)+SB_X.replace('@',x.id)+'</div>';
  }
  function sbTabloHtml(x){
    var o=x.o,c=o.sutunlar||[],h='<div class="sb-tbl"><div class="sb-tbas"><b>'+esc(o.baslik||'Tablo')+(o.sema?' <small>(şema)</small>':'')+'</b>'+sbSayfaDugme(o.sayfa)+SB_X.replace('@',x.id)+'</div><div class="sb-tw" tabindex="0"><table>';
    if(c.length)h+='<thead><tr>'+c.map(function(t){return '<th>'+esc(t)+'</th>';}).join('')+'</tr></thead>';
    h+='<tbody>'+(o.satirlar||[]).map(function(r){return '<tr>'+(r||[]).map(function(t,i){return (i===0?'<th scope="row">':'<td>')+esc(t)+(i===0?'</th>':'</td>');}).join('')+'</tr>';}).join('')+'</tbody></table></div></div>';
    return h;
  }
  function sbSoruHtml(x){
    var o=x.o,sec=o.secenekler||[],cv=!!(o.cevap||o.cevapNoktalari),ac=!!(SB.cv&&SB.cv[x.id]),h;
    h='<div class="sb-q"><div class="sb-qt"><div class="sb-t"><b>'+esc(o.no!==undefined?o.no+'. ':'')+'</b>'+esc(o.t)+'</div>'+sbSayfaDugme(o.sayfa)+SB_X.replace('@',x.id)+'</div>';
    if(sec.length)h+='<ul class="sb-sec">'+sec.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul>';
    if(cv){
      h+='<button type="button" class="sb-cv" data-q="'+x.id+'" aria-expanded="'+ac+'">'+(ac?'Cevabı gizle':'Cevabı göster')+'</button>';
      h+='<div class="sb-cvp"'+(ac?'':' hidden')+'>'+(o.cevap?'<b>Cevap: '+esc(o.cevap)+'</b>'+(o.aciklama?' · '+esc(o.aciklama):''):'<b>Cevap noktaları:</b> '+esc(o.cevapNoktalari))+'</div>';
    }else if(sec.length)h+='<p class="sb-bos">Cevap anahtarı notta bulunamadı.</p>';
    return h+'</div>';
  }
  /* Önemli kanun maddeleri: kitapta kaç kez geçtiği, seçili özette ve tanım/şart cümlelerinde geçip geçmediği */
  var SB_ONEM_TAVAN={k:4,o:6,u:10};
  function sbOnemliMaddeler(){
    var v=SB.m.sablon.veri||{},oz=(v.ozet||{})[sbOK()]||[],g={},i;
    var metin=function(o){return (o.t||'')+' '+((o.maddeler||[]).join(' '));};
    var ozT=oz.map(metin),tsT=(v.tanimlar||[]).map(metin).concat((v.sartlar||[]).map(metin));
    (v.atiflar||[]).forEach(function(a){
      if(a.mulga||a.yok||a.belirsiz||!a.madde)return;
      var no=sbNo(a,v),key=(no||a.kanun)+'|'+a.madde;
      var e=g[key];if(!e){e=g[key]={a:a,no:no,madde:String(a.madde),adet:0,sayfalar:[],oz:0,ts:0};}
      e.adet+=a.adet||1;(a.sayfalar||[a.sayfa]).forEach(function(p){if(p&&e.sayfalar.indexOf(p)<0)e.sayfalar.push(p);});
    });
    var L=Object.keys(g).map(function(k){return g[k];});
    L.forEach(function(e){
      var kis=String(e.a.kanun||'').replace(/[.\s]+$/,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      var re=new RegExp('(^|[^0-9])(m|md|mad)\\.?\\s*'+e.madde+'(?![0-9])|(^|[^0-9])'+e.madde+'\\s*\\.\\s*madde','i'),reK=kis?new RegExp(kis.split(/\s+/)[0],'i'):null;
      var es=function(t){return re.test(t)&&(!reK||reK.test(t));};
      ozT.forEach(function(t){if(es(t))e.oz++;});tsT.forEach(function(t){if(es(t))e.ts++;});
      e.onem=Math.log(1+e.adet)*1.5+e.oz*2.5+e.ts*1.5+Math.max(0,e.sayfalar.length-1)*.4;
    });
    L=L.filter(function(e){return e.oz>0||e.adet>=2||e.ts>0;}).sort(function(x,y){return y.onem-x.onem;});
    return L.slice(0,SB_ONEM_TAVAN[sbOK()]||6);
  }
  function sbOnemliHtml(){
    var L=sbOnemliMaddeler(),v=SB.m.sablon.veri||{};
    if(L.length<2)return '';
    var h='<div class="sb-onem"><div class="sb-onem-b">Öne çıkan kanun maddeleri</div><div class="sb-onem-l">';
    L.forEach(function(e,i){
      var ad=sbKanunAd(e.no,e.a,v),kisa=String(e.a.kanun||'').length<=8?e.a.kanun:(e.no?kanAd(e.no):ad);
      h+='<span class="sb-at'+(i<2?' sb-onde':'')+'" title="'+esc(ad+' m. '+e.madde+' · kitapta '+e.adet+' kez'+(e.oz?' · özette geçiyor':''))+'"><button type="button" class="sb-am'+(e.no?'':' pasif')+'" data-no="'+esc(e.no||'')+'" data-n="'+esc(e.madde)+'">'+(i<2?'★ ':'')+esc(kisa)+' m. '+esc(e.madde)+'</button>'+sbSayfaListe(e.sayfalar.sort(function(a,b){return a-b;}))+'</span>';
    });
    return h+'</div></div>';
  }
  function sbBolumHtml(k,ad){
    var l=sbGorunur(k),h='',bos='',say=l.length||(l.kalan?'kapalı':0);
    if((k==='g'||k==='n'||k==='b'||k==='y'||k==='q')&&!sbListe(k).length)return '';
    if(k==='z'){
      var isk=sbIskelet();say=sbOzetSay(l);
      if(isk)h+='<p class="sb-iskelet">Bu not zaten özet niteliğinde; kısaltmak yerine yapısı gösteriliyor.</p>';
      if(sbSunum())h+='<p class="sb-iskelet">Bu dosya bir sunum (slayt). Her başlığın altında tanımı ve ana noktaları var; örnekler ayrı bölümde.</p>';
      h+='<div class="sb-ara" role="group" aria-label="Özet uzunluğu">';
      ['k','o','u'].forEach(function(a){h+='<button type="button" data-o="'+a+'" class="'+(sbOK()===a?'on':'')+'" aria-pressed="'+(sbOK()===a)+'"><b>'+SB_AD[a]+'</b><small>'+sbOzetSayOran(a)+' '+(isk||sbSunum()?'madde':'cümle')+'</small></button>';});
      h+='</div>';
      var on=null;
      l.forEach(function(x){
        var b=x.o.baslik||'';
        if(b!==on){h+=b?'<div class="sb-grup" title="'+esc(b)+'">'+esc(sbKes(b,100))+'</div>':'';on=b;}
        h+=sbOge('z',x);
      });
      if(!isk&&!sbSunum())h+=sbOnemliHtml();
    }else if(k==='e'){
      var oe=null;
      l.forEach(function(x){
        var b=x.o.baslik||'';
        if(b!==oe){h+=b?'<div class="sb-grup" title="'+esc(b)+'">'+esc(sbKes(b,100))+'</div>':'';oe=b;}
        h+=sbOge('e',x);
      });
    }else if(k==='b'){
      l.forEach(function(x){h+=sbTabloHtml(x);});
    }else if(k==='q'){
      var dn=null;
      l.forEach(function(x){
        var d=x.o.deneme;
        if(d!==dn){h+=d?'<div class="sb-grup">Deneme '+esc(d)+(x.o.secenekler?' · test soruları':' · klasik sorular')+'</div>':'';dn=d;}
        h+=sbSoruHtml(x);
      });
    }else if(k==='y'){
      h+='<p class="sb-iskelet">Bu kısım notu derleyen kişi tarafından eklenmiş; hocanın ifadesi değildir. Özete katılmadı.</p>';
      l.forEach(function(x){h+=sbOge('y',x);});
    }else if(k==='a'){
      var v=SB.m.sablon.veri,bel=false,sn=sbAtifSinirla(sbAtifGrup(l,v));
      sn.g.forEach(function(g){
        h+='<div class="sb-kn">'+esc(g.ad)+'<small>'+g.l.length+' madde</small></div><div>';
        g.l.forEach(function(e){
          var o=e.o,pas=!g.no||e.yok||o.mulga;if(o.belirsiz||e.yok)bel=true;
          var ad2=(e.adet>1?'<i>×'+e.adet+'</i>':'');
          var ipucu=o.mulga?'Mülga (eski) kanun; güncel kanunda bağlanmaz':(e.yok?'Bu kanunda böyle bir madde yok; eski kanuna ait olabilir':(o.belirsiz?'Kanun adı metinde net değil':''));
          h+='<span class="sb-at'+((o.belirsiz||e.yok||o.mulga)?' bel':'')+'"'+(ipucu?' title="'+ipucu+'"':'')+'><button type="button" class="sb-am'+(pas?' pasif':'')+'" data-no="'+esc(pas?'':g.no)+'" data-n="'+esc(e.madde)+'">m. '+esc(e.madde)+ad2+'</button>'+sbSayfaListe(e.sayfalar)+SB_X.replace('@',e.ids.join(','))+'</span>';
        });
        h+='</div>';
      });
      if(sn.kalan>0)h+='<div class="sb-ek"><button type="button" class="sb-tum" data-k="a">…ve '+sn.kalan+' kanun daha · tümünü göster</button></div>';
      if(bel)h+='<p class="pm-kucuk" style="margin:8px 0 0">Kesik çizgili olanlarda kanun adı net değil, madde bu kanunda bulunmuyor ya da kanun mülga; açmadan önce kontrol et.</p>';
    }else{
      l.forEach(function(x){h+=sbOge(k,x);});
    }
    if(l.kalan>0)h+='<div class="sb-ek"><button type="button" class="sb-tum" data-k="'+k+'">'+(l.length?'…ve '+l.kalan+' öğe daha · tümünü göster':'Kısa özette kapalı · '+l.kalan+' öğeyi göster')+'</button></div>';
    if(k==='i'){
      var tum=sbListe('i').length;
      if(tum>l.length||SB.ist)h+='<div class="sb-ek"><button type="button" id="sb-ist">'+(SB.ist?'Yalnız güçlü olanları göster':'Tümünü göster ('+tum+')')+'</button></div>';
    }
    if(!l.length&&!l.kalan&&k!=='i')bos='<p class="sb-bos">Bu bölümde gösterilecek öğe yok.</p>';
    if(k==='i'&&!l.length&&!l.kalan)bos='<p class="sb-bos">Güçlü bir istisna bulunamadı.</p>';
    return '<section class="sb-kart'+(SB_ACIK[k]?'':' kapali')+'" data-k="'+k+'"><button type="button" class="sb-bas" aria-expanded="'+(SB_ACIK[k]?'true':'false')+'"><b>'+ad+'</b><i>'+say+'</i></button><div class="sb-govde">'+bos+h+'</div></section>';
  }
  function sbCiz(){
    var S=SB;if(!S||!S.m.sablon)return;
    var sb=S.m.sablon,v=sb.veri||{},ok=sbOK(),isk=sbIskelet()||sbSunum();
    sbMsg.hidden=true;sbIc.hidden=false;sbKay.classList.remove('sb-yukl');clearInterval(SB_ASK_T);
    sbIc.className='sb-ic sb-pdfmod';
    var uy=sb.okunamayan>0?'<div class="sb-uyari">'+sb.okunamayan+' sayfa okunamadı (el yazısı ya da bulanık fotoğraf); özete katılmadı.</div>':'';
    var bl='Odak Okuma geri bildirimi: '+sbBaslik().t,
      gv='Not: '+sbBaslik().t+'\nUzunluk: '+SB_AD[ok]+' · Mod: '+(v.mod||'ozet')+'\nCihaz: '+(window.Capacitor?'Android uygulaması':'Web')+'\n\nGereksiz olan cümle/bölüm:\n\nEksik olan (özete girmesi gereken):\n\nYanlış yazılan/bozuk görünen:\n';
    var fb='<a class="sb-bildir" href="mailto:odak.lex@gmail.com?subject='+encodeURIComponent(bl)+'&body='+encodeURIComponent(gv)+'">Odak Okuma Beta · Eksik ya da yanlış bildir</a>';
    var h='<div class="sb-pdfu"><div class="sb-ara" role="group" aria-label="Odak Okuma uzunluğu" style="--sb-i:'+['k','o','u'].indexOf(ok)+'">';
    ['k','o','u'].forEach(function(a){h+='<button type="button" data-o="'+a+'" class="'+(ok===a?'on':'')+'" aria-pressed="'+(ok===a)+'"><b>'+SB_AD[a]+'</b><small id="sb-ss-'+a+'">'+(SB_PDF.sayfa[sbPdfAnahtar(a)]?SB_PDF.sayfa[sbPdfAnahtar(a)]+' sayfa':(sbOzetSayOran(a)+' '+(isk?'madde':'cümle')))+'</small></button>';});
    h+='</div><div class="sb-pdfu-b"><button type="button" class="sb-pdfu-d" data-p="gece" aria-pressed="'+(sbGece()?'true':'false')+'" aria-label="Gece okuma" title="Gece okuma">'+(sbGece()?SB_IK.gunes:SB_IK.ay)+'</button><button type="button" class="sb-pdfu-d" data-p="tam" aria-label="Tam ekran" title="Tam ekran">'+SB_IK.tam+'</button><button type="button" class="sb-pdfu-d on" data-p="indir" aria-label="PDF indir" title="PDF indir">'+SB_IK.indir+'<span>İndir</span></button></div></div>';
    var bilgi='<details class="sb-nedir"><summary>Odak Okuma nedir? Neden güvenilir?</summary>'+
      '<p><b>Odak Okuma</b>, yüklediğin kitabı ya da ders notunu baştan sona okuyup her bölümün en önemli cümlelerini, tanımlarını, şartlarını ve kanun maddelerini işaretler; Kısa, Orta ve Uzun olarak yazdırılabilir bir PDF sunar.</p>'+
      '<p><b>Neden bir yapay zekâ özeti değil?</b> Çünkü hiçbir şey yazmaz. Yapay zekâ özetleri metni kendi cümleleriyle yeniden kurar; kitapta olmayan bir bilgi ekleyebilir, bir şartı atlayabilir, bir maddeyi yanlış aktarabilir. Hukukta tek bir yanlış kelime sınavda puan, uygulamada hak kaybı demektir. Burada gördüğün her cümle kitabın kendisindedir; yanındaki sayfa numarasıyla kaynağına dönüp kontrol edebilirsin. Ders deşifrelerinde yalnızca “şimdi”, “değil mi” gibi konuşma dolguları ve “sadece ve sadece” gibi tekrarlar silinir; hiçbir kelime eklenmez, değiştirilmez.</p>'+
      '<p><b>Ne kadar isabetli?</b> Testlerimizde, düzgün taranmış hukuk kitaplarında seçilen cümlelerin yaklaşık 4’te 3’ü, bir öğrencinin kendi altını çizdiği cümlelerle örtüştü.</p>'+
      '<ul><li><b>Güvenilir:</b> yalnızca kitaptaki cümleler, her biri sayfa numarasıyla.</li><li><b>Hızlı tekrar:</b> sınavdan önce bir bölümün omurgası dakikalar içinde.</li><li><b>Tablolar ve uyarı kutuları aynen:</b> kitaptaki çizimli tablolar resim olarak, yazarın uyarı kutuları çerçeveli olarak olduğu gibi alınır.</li><li><b>Kanun maddeleri tek bakışta:</b> öne çıkan maddeler ayrıca listelenir.</li><li><b>Gizli:</b> kitabın telefonundan çıkmaz; internet gerekmez.</li></ul>'+
      '<p><b>Neyi yapmaz?</b> Kitabı senin yerine okumaz: iyi bir öğrencinin ilk okumada altını çizeceği yerleri gösterir; anlamak ve bağlantı kurmak yine senin işin. En iyi sonucu düzgün taranmış ya da dijital PDF’lerde verir.</p></details>';
    sbIc.innerHTML=uy+h+'<div class="sb-sayfalar" id="sb-sayfalar"><p class="sb-pdf-m"><i class="sb-donen" aria-hidden="true"></i>PDF hazırlanıyor…</p></div>'+bilgi+fb;
    sbSayfalariCiz();
    $('sb-yenile').hidden=false;$('sb-pay').hidden=true;   // eski paylaş çubuğu kalktı: indirme araç çubuğundaki İndir'de
  }
  function sbKaydetM(){if(SB)metaYaz(SB.m).catch(function(){});}
  function sbNotYaz(){
    clearTimeout(sbNotT);
    var e=$('sb-not');
    if(SB&&SB.m.sablon&&e&&e.value!==(SB.m.sablon.not||'')){SB.m.sablon.not=e.value;sbKaydetM();}
  }
  sbIc.addEventListener('input',function(e){
    if(e.target.id!=='sb-not')return;
    clearTimeout(sbNotT);sbNotT=setTimeout(sbNotYaz,600);
  });
  sbIc.addEventListener('click',function(e){
    if(!SB||!SB.m.sablon)return;
    var t=e.target,b;
    if((b=t.closest('.sb-x'))){
      var kl=SB.m.sablon.kaldirilan=SB.m.sablon.kaldirilan||[];
      b.getAttribute('data-x').split(',').forEach(function(id){if(id&&kl.indexOf(id)<0)kl.push(id);});
      sbKaydetM();sbCiz();return;
    }
    if((b=t.closest('.sb-pdfu-d'))){var pp=b.getAttribute('data-p');if(pp==='tam')sbTamAc();else if(pp==='gece')sbGeceDegis();else sbPdfIslem(pp,b);return;}
    if((b=t.closest('.sb-tum'))){SB.tum[b.getAttribute('data-k')]=1;sbCiz();return;}
    if((b=t.closest('.sb-s'))){sbSayfaAc(parseInt(b.getAttribute('data-s'),10)||1);return;}
    if((b=t.closest('.sb-am'))){
      var no=b.getAttribute('data-no');if(!no)return;
      madAc({no:no,n:b.getAttribute('data-n')});return;
    }
    if((b=t.closest('.sb-ara button'))){
      SB.m.sablon.oran=SB_ORAN[b.getAttribute('data-o')]||.2;sbKaydetM();sbCiz();return;
    }
    if((b=t.closest('.sb-cv'))){
      var qi=b.getAttribute('data-q');SB.cv[qi]=!SB.cv[qi];
      var pn=b.nextElementSibling;pn.hidden=!SB.cv[qi];b.textContent=SB.cv[qi]?'Cevabı gizle':'Cevabı göster';b.setAttribute('aria-expanded',SB.cv[qi]?'true':'false');return;
    }
    if(t.closest('#sb-ist')){SB.ist=!SB.ist;sbCiz();return;}
    if(t.closest('#sb-geri-al')){SB.m.sablon.kaldirilan=[];sbKaydetM();sbCiz();return;}
    if((b=t.closest('.sb-bas'))&&b.tagName==='BUTTON'){
      var sec=b.parentNode,k=sec.getAttribute('data-k');
      var ac=sec.classList.contains('kapali');
      SB_ACIK[k]=ac?1:0;sec.classList.toggle('kapali',!ac);b.setAttribute('aria-expanded',ac?'true':'false');
    }
  });
  function sbSayfaAc(n){
    var m=SB&&SB.m;if(!m||G)return;
    m.sonSayfa=n;gorAc(m.id);
  }
  $('sb-yenile').addEventListener('click',function(){if(SB)sbCikar(SB.m);});
  // paylaş / dışa aktar: önce belge modeli (metin ve PDF aynı modelden üretilir)
  var SB_ALT='Kaynak: @. Odak Okuma: buradaki her cümle kaynağın kendisinden, sayfa numarasıyla alınmıştır; hiçbir bilgi eklenmemiştir · Lex Odak (lexodak.com)';
  function sbBelge(){
    var m=SB.m,s=m.sablon,v=s.veri||{},B=[];
    var bb=sbBaslik();B.push({tip:'baslik',t:bb.t,alt:bb.alt});
    if(s.not&&s.not.trim()){B.push({tip:'bolum',t:'Notum'});B.push({tip:'p',t:s.not.trim()});}
    SB_BOL.forEach(function(b){
      var k=b[0];if(k==='q')return;
      var l=sbGorunur(k);if(!l.length&&!(k==='z'&&(SB_GORSEL.l||[]).some(function(g){return g.src;})))return;
      B.push({tip:'bolum',t:b[1]});
      if(k==='y')B.push({tip:'etiket',t:'Notu derleyen eklemiş; hocanın ifadesi değildir.'});
      if(k==='z'){
        if(sbIskelet())B.push({tip:'etiket',t:'Bu not zaten özet niteliğinde; kısaltmak yerine yapısı gösteriliyor.'});
        var on=null,G=(SB_GORSEL.l||[]).filter(function(g){return g.tur==='tablo'&&g.src;}).slice().sort(function(a,b){return a.s-b.s||a.yo-b.yo;}),gi=0;
        var KT=(SB_GORSEL.l||[]).filter(function(g){return g.tur==='kutu'&&g.metin;}).map(function(g){var t=String(g.metin).replace(/([a-zçğıöşüâîû])- ([a-zçğıöşüâîû])/g,'$1$2');return {s:g.s,n:sbNormAd(t).replace(/ /g,''),t:t,bas:false};});
        var gorselBas=function(sinir){while(gi<G.length&&(sinir===null||G[gi].s<sinir)){var g=G[gi++];B.push({tip:'resim',src:g.src,gm:g.gm,hm:g.hm,sayfa:g.s,tur:g.tur,sema:g.sema,tam:g.tam});}};
        l.forEach(function(x){
          var o=x.o,bs=o.baslik||'';
          gorselBas(o.sayfa||0);
          if(o.t&&KT.length){
            var nt=sbNormAd(o.t).replace(/ /g,'').slice(0,50),kt=null;
            if(nt.length>20)for(var ki=0;ki<KT.length;ki++){if(Math.abs(KT[ki].s-(o.sayfa||0))<=1&&KT[ki].n.indexOf(nt)>=0){kt=KT[ki];break;}}
            if(kt){if(bs!==on){if(bs)B.push({tip:'grup',t:sbKes(bs,100)});on=bs;}if(!kt.bas){kt.bas=true;B.push({tip:'kutu',t:kt.t,sayfa:kt.s});}return;}
          }
          if(bs!==on){if(bs)B.push({tip:'grup',t:sbKes(bs,100)});on=bs;}
          var alt=(o.maddeler||[]).slice();
          if(o.t)B.push({tip:'madde',t:o.t,sayfa:o.sayfa,alt:alt});
          else alt.forEach(function(t,i){B.push({tip:'madde',t:t,sayfa:i===0?o.sayfa:0});});
        });
        gorselBas(null);
        if(!sbIskelet()&&!sbSunum()){
          var om=sbOnemliMaddeler();
          if(om.length>=2){B.push({tip:'grup',t:'Öne çıkan kanun maddeleri'});
            om.forEach(function(e,i){var kisa=String(e.a.kanun||'').length<=8?e.a.kanun:(e.no?kanAd(e.no):sbKanunAd(e.no,e.a,v));
              B.push({tip:'madde',t:(i<2?'Önemli: ':'')+kisa+' m. '+e.madde+' — kitapta '+e.adet+' kez'+(e.oz?', özette geçiyor':''),sayfa:e.sayfalar[0]||0});});}
        }
      }else if(k==='b'){
        l.forEach(function(x){B.push({tip:'tablo',baslik:x.o.baslik||'Tablo',sayfa:x.o.sayfa,sutunlar:x.o.sutunlar||[],satirlar:x.o.satirlar||[]});});
      }else if(k==='a'){
        sbAtifSinirla(sbAtifGrup(l,v)).g.forEach(function(g){
          B.push({tip:'madde',t:g.ad+': '+g.l.map(function(x){var sf=x.sayfalar.slice(0,4);return 'm. '+x.madde+(x.yok?' (bu kanunda yok)':'')+(sf.length?' (s. '+sf.join(', ')+')':'');}).join(', ')});
        });
      }else if(k==='e'){
        var oe=null;
        l.forEach(function(x){
          var bs=x.o.baslik||'';
          if(bs!==oe){if(bs)B.push({tip:'grup',t:sbKes(bs,100)});oe=bs;}
          B.push({tip:'madde',t:x.o.t||'',sayfa:x.o.sayfa,alt:[]});
        });
      }else{
        l.forEach(function(x){
          var alt=(x.o.maddeler||[]).slice();
          B.push({tip:'madde',t:(k==='y'&&x.o.ad?x.o.ad+': ':'')+(x.o.t||''),sayfa:x.o.sayfa,alt:alt});
        });
      }
    });
    return B;
  }
  function sbMetin(){
    var m=SB.m,B=sbBelge(),L=[],kaynak=$('sb-kaynak').checked;
    B.forEach(function(b){
      if(b.tip==='baslik'){L.push('# '+b.t+' - Odak Okuma');if(b.alt)L.push('Dosya: '+b.alt);}
      else if(b.tip==='bolum')L.push('','## '+b.t);
      else if(b.tip==='grup')L.push('','### '+b.t);
      else if(b.tip==='p'){L.push(b.t);}
      else if(b.tip==='etiket')L.push('('+b.t+')');
      else if(b.tip==='madde'){
        L.push('- '+b.t+(b.sayfa?' (s. '+b.sayfa+')':''));
        (b.alt||[]).forEach(function(t){L.push('  - '+t);});
      }else if(b.tip==='kutu'){
        yaz('normal',10.5);var kl=sar(b.t+' (s. '+b.sayfa+')',GEN-14),kh=kl.length*sat(10.5)+5;
        yer(Math.min(kh,40));y+=1;
        var kalan=kl.slice();
        while(kalan.length){
          var sigan=Math.max(1,Math.floor((H-ALT-y-5)/sat(10.5))),parca=kalan.splice(0,sigan),ph2=parca.length*sat(10.5)+5;
          doc.setFillColor(246,241,236);doc.setDrawColor(230,220,210);doc.roundedRect(M,y,GEN,ph2,1.5,1.5,'FD');
          doc.setFillColor(201,162,39);doc.rect(M,y,1.4,ph2,'F');
          yaz('normal',10.5);doc.setTextColor(60,40,30);
          parca.forEach(function(ln,ii){doc.text(ln,M+7,y+2.5+10.5*PT*.82+ii*sat(10.5));});
          doc.setTextColor(0,0,0);y+=ph2+2;if(kalan.length){doc.addPage();y=M;}
        }
        y+=1;
      }else if(b.tip==='kutu'){L.push('> Uyarı: '+b.t+' (s. '+b.sayfa+')');
      }else if(b.tip==='resim'){L.push('[Kaynaktaki '+(b.tur==='kutu'?'uyarı kutusu':'tablo')+' (s. '+b.sayfa+') – PDF çıktısında resim olarak]');
      }else if(b.tip==='tablo'){
        L.push('','Tablo: '+b.baslik+(b.sayfa?' (s. '+b.sayfa+')':''));
        if(b.sutunlar.length)L.push('| '+b.sutunlar.join(' | ')+' |','|'+b.sutunlar.map(function(){return '---';}).join('|')+'|');
        b.satirlar.forEach(function(r){L.push('| '+r.join(' | ')+' |');});
      }
    });
    if(kaynak)L.push('','---',SB_ALT.replace('@',sbBaslik().dosya));
    return L.join('\n').replace(/\*\*/g,'')+'\n';
  }
  async function sbPaylas(){
    if(!SB||!SB.m.sablon)return;
    sbNotYaz();
    var m=SB.m,metin=sbMetin(),ad=guvenliAd({ad:sbBaslik().dosya+' - şablon',tur:'pdf'}).replace(/\.pdf$/,'')+'.txt';
    var so=await window.LEX_DOSYA(null,ad,'text/plain;charset=utf-8',metin,{baslik:sbBaslik().t+' - Odak Okuma'});
    if(so==='indirildi')bildir('Özet metin dosyası olarak indirildi.');
    else if(so==='hata')bildir('Paylaşılamadı.',true);
  }
  // PDF: jsPDF + Noto Sans (lib/), yalnızca dışa aktarırken yüklenir
  var sbPdfLP=null;
  function sbPdfYukle(){
    if(sbPdfLP)return sbPdfLP;
    var beta=function(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.arrayBuffer();});};
    var b64=function(ab){var u=new Uint8Array(ab),s='',i;for(i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);};
    sbPdfLP=Promise.all([
      window.jspdf?Promise.resolve():new Promise(function(ok,hata){var sc=document.createElement('script');sc.src='lib/jspdf.umd.min.js';sc.onload=ok;sc.onerror=function(){hata(new Error('jspdf'));};document.head.appendChild(sc);}),
      beta('lib/NotoSans-Regular.ttf'),beta('lib/NotoSans-Bold.ttf'),beta('icon-192.png').catch(function(){return null;})
    ]).then(function(r){return {jsPDF:window.jspdf.jsPDF,r:b64(r[1]),b:b64(r[2]),logo:r[3]?'data:image/png;base64,'+b64(r[3]):null};}).catch(function(e){sbPdfLP=null;throw e;});
    return sbPdfLP;
  }
  function sbPdfYap(K,B,kaynak,ad){
    var doc=new K.jsPDF({unit:'mm',format:'a4',compress:true}),W=210,H=297,M=18,ALT=kaynak?22:16,GEN=W-2*M,y=M;
    doc.addFileToVFS('NotoSans-Regular.ttf',K.r);doc.addFont('NotoSans-Regular.ttf','NotoSans','normal');
    doc.addFileToVFS('NotoSans-Bold.ttf',K.b);doc.addFont('NotoSans-Bold.ttf','NotoSans','bold');
    doc.setProperties({title:sbTemizAd(ad)+' - Odak Okuma',creator:'Lex Odak'});
    var PT=0.3528;
    function pdfMetin(t){return String(t).replace(/\*\*/g,'').replace(/\s*→\s*/g,' – ').replace(/\s*←\s*/g,' – ').replace(/[★✦✓]/g,'');}
    function sar(t,gen){
      var ham=pdfMetin(t).split(/ +/),tk=[],i,j;
      for(i=0;i<ham.length;i++){
        var w=ham[i];
        if(/^\(s\.?$/.test(w)&&i+1<ham.length){j=i;while(j+1<ham.length&&!/\)[,;.]?$/.test(ham[j])&&j-i<8)j++;w=ham.slice(i,j+1).join('\u00A0');i=j;}
        tk.push(w);
      }
      var ls=[],cur='';
      tk.forEach(function(w){
        var dn=cur?cur+' '+w:w;
        if(!cur||doc.getTextWidth(dn)<=gen){cur=dn;}else{ls.push(cur);cur=w;}
        if(doc.getTextWidth(cur)>gen){var pr=doc.splitTextToSize(cur,gen);cur=pr.pop();pr.forEach(function(x){ls.push(x);});}
      });
      if(cur)ls.push(cur);
      return ls;
    }
    function yaz(st,pt){doc.setFont('NotoSans',st);doc.setFontSize(pt);}
    function sat(pt,k){return pt*PT*(k||1.42);}
    function yer(h){if(y+h>H-ALT){doc.addPage();y=M;return true;}return false;}
    function par(t,pt,st,x0,gen,aralik){
      yaz(st,pt);var ls=sar(t,gen),h=sat(pt),i;
      for(i=0;i<ls.length;i++){yer(h);doc.text(ls[i],x0,y+pt*PT*.82);y+=h;}
      y+=aralik||0;
    }
    function tablo(b){
      var n=Math.max(b.sutunlar.length,b.satirlar.reduce(function(a,r){return Math.max(a,r.length);},0)),pt=9,ic=1.6,i,j;
      if(!n)return;
      var gen=[],tp=0,mx=[];
      for(j=0;j<n;j++){var uz=String(b.sutunlar[j]||'').length;b.satirlar.forEach(function(r){uz=Math.max(uz,Math.min(String((r||[])[j]||'').length,60));});mx.push(Math.max(uz,6));tp+=Math.max(uz,6);}
      mx.forEach(function(u){gen.push(Math.max(GEN*u/tp,n>5?16:24));});
      var tg=gen.reduce(function(a,c){return a+c;},0);gen=gen.map(function(g){return g*GEN/tg;});
      var mn=[];
      for(j=0;j<n;j++){
        var kw=0;
        [b.sutunlar].concat(b.satirlar).forEach(function(r,ri){
          yaz((ri===0||j===0)?'bold':'normal',pt);
          pdfMetin((r||[])[j]||'').split(/\s+/).forEach(function(w){kw=Math.max(kw,doc.getTextWidth(w));});
        });
        mn.push(Math.min(kw+2*ic+1,GEN/2));
      }
      for(var it=0;it<4;it++){
        var fazla=0,esn=0;
        for(j=0;j<n;j++){if(gen[j]<mn[j]){fazla+=mn[j]-gen[j];gen[j]=mn[j];}else esn+=gen[j]-mn[j];}
        if(fazla<=0.01||esn<=0)break;
        for(j=0;j<n;j++){if(gen[j]>mn[j])gen[j]-=fazla*(gen[j]-mn[j])/esn;}
      }
      function satirCiz(r,bas){
        var hc=[],mh=0;
        for(j=0;j<n;j++){yaz((bas||j===0)?'bold':'normal',pt);var ls=doc.splitTextToSize(pdfMetin((r||[])[j]||''),gen[j]-2*ic);hc.push(ls);mh=Math.max(mh,ls.length);}
        var h=mh*sat(pt,1.3)+2*ic*.8;
        if(y+h>H-ALT){doc.addPage();y=M;if(!bas&&b.sutunlar.length)satirCiz(b.sutunlar,true);}
        var x=M;
        doc.setDrawColor(190,170,174);doc.setLineWidth(.2);
        for(j=0;j<n;j++){
          if(bas){doc.setFillColor(245,236,238);doc.rect(x,y,gen[j],h,'FD');}else doc.rect(x,y,gen[j],h);
          yaz((bas||j===0)?'bold':'normal',pt);
          for(i=0;i<hc[j].length;i++)doc.text(hc[j][i],x+ic,y+ic*.8+pt*PT*.82+i*sat(pt,1.3));
          x+=gen[j];
        }
        y+=h;
      }
      yer(34);
      par('Tablo: '+b.baslik+(b.sayfa?' (s. '+b.sayfa+')':''),10.5,'bold',M,GEN,1.2);
      if(b.sutunlar.length)satirCiz(b.sutunlar,true);
      b.satirlar.forEach(function(r){satirCiz(r,false);});
      y+=4;
    }
    B.forEach(function(b){
      if(b.tip==='baslik'){
        doc.setTextColor(112,56,0);par(b.t,18,'bold',M,GEN,1);doc.setTextColor(0,0,0);   /* başlıklar koyu altın-kahve: gece okumada (ters çevirme süzgeci) altına döner */
        if(b.alt)par('Dosya: '+b.alt,10,'normal',M,GEN,1);
        par('Odak Okuma · '+new Date().toLocaleDateString('tr-TR'),10,'normal',M,GEN,4);
      }else if(b.tip==='bolum'){
        y+=3;yer(14);doc.setTextColor(112,56,0);par(b.t,14,'bold',M,GEN,0);doc.setTextColor(0,0,0);
        doc.setDrawColor(118,43,55);doc.setLineWidth(.4);doc.line(M,y,M+GEN,y);y+=2.5;
      }else if(b.tip==='grup'){yer(14);y+=1.5;doc.setTextColor(112,56,0);par(b.t,11.5,'bold',M,GEN,.8);doc.setTextColor(0,0,0);
      }else if(b.tip==='p'){par(b.t,11,'normal',M,GEN,2);
      }else if(b.tip==='etiket'){par(b.t,9.5,'normal',M,GEN,2);
      }else if(b.tip==='madde'){
        var t=b.t+(b.sayfa?' (s. '+b.sayfa+')':'');
        yer(sat(11)*2);yaz('normal',11);doc.text('•',M+1.2,y+11*PT*.82);
        par(t,11,'normal',M+6,GEN-6,.9);
        (b.alt||[]).forEach(function(a){yer(sat(10.5)*2);yaz('normal',10.5);doc.text('–',M+7,y+10.5*PT*.82);par(a,10.5,'normal',M+12,GEN-12,.5);});
        if((b.alt||[]).length)y+=.6;
      }else if(b.tip==='tablo'){tablo(b);
      }else if(b.tip==='kutu'){
        yaz('normal',10.5);var kl=sar(b.t+' (s. '+b.sayfa+')',GEN-14),kh=kl.length*sat(10.5)+5;
        yer(Math.min(kh,40));y+=1;
        var kalan=kl.slice();
        while(kalan.length){
          var sigan=Math.max(1,Math.floor((H-ALT-y-5)/sat(10.5))),parca=kalan.splice(0,sigan),ph2=parca.length*sat(10.5)+5;
          doc.setFillColor(246,241,236);doc.setDrawColor(230,220,210);doc.roundedRect(M,y,GEN,ph2,1.5,1.5,'FD');
          doc.setFillColor(201,162,39);doc.rect(M,y,1.4,ph2,'F');
          yaz('normal',10.5);doc.setTextColor(60,40,30);
          parca.forEach(function(ln,ii){doc.text(ln,M+7,y+2.5+10.5*PT*.82+ii*sat(10.5));});
          doc.setTextColor(0,0,0);y+=ph2+2;if(kalan.length){doc.addPage();y=M;}
        }
        y+=1;
      }else if(b.tip==='resim'){
        var gm=Math.min(GEN,b.gm||GEN),hm=(b.hm||40)*gm/(b.gm||GEN),azH=H-ALT-M-8;
        if(hm>azH){gm=gm*azH/hm;hm=azH;}
        yer(hm+7);y+=1;
        try{doc.addImage(b.src,'JPEG',M+(GEN-gm)/2,y,gm,hm,undefined,'FAST');}catch(e){}
        y+=hm+.8;yaz('normal',8.5);doc.setTextColor(120,104,108);
        doc.text((b.tam?'Kaynaktaki şema sayfası':b.sema?'Kaynaktaki şema':b.tur==='kutu'?'Kaynaktaki uyarı kutusu':'Kaynaktaki tablo')+' (s. '+b.sayfa+')',M+(GEN+gm)/2,y+8.5*PT*.82,{align:'right'});
        doc.setTextColor(0,0,0);y+=sat(8.5)+2.5;
      }
    });
    var n=doc.getNumberOfPages(),i;
    for(i=1;i<=n;i++){
      doc.setPage(i);doc.setTextColor(110,96,99);
      var lx=0;if(K.logo){try{doc.addImage(K.logo,'PNG',M,kaynak?H-ALT+7:H-12.5,6,6,'lexlogo','FAST');lx=8;}catch(e){}}
      if(kaynak){yaz('normal',8);var ls=doc.splitTextToSize(SB_ALT.replace('@',sbTemizAd(ad)),GEN-22-lx);doc.text(ls,M+lx,H-ALT+10);}
      yaz('normal',9);doc.text(i+' / '+n,W-M,H-8,{align:'right'});
      doc.setTextColor(0,0,0);
    }
    return doc.output('blob');
  }
  var sbPdfCalisiyor=false;
  /* ---------- Özet = PDF: sayfalar doğrudan panelde (A4), üstte Kısa/Orta/Uzun ---------- */
  var SB_PDF={anahtar:'',blob:null,is:0,sayfa:{},doc:null,gozcu:null};
  function sbPdfAnahtar(a){var s=SB&&SB.m&&SB.m.sablon;return s?[SB.m.id,s.tarih,a||sbOK(),$('sb-kaynak').checked?1:0].join('|'):'';}
  async function sbPdfBlob(){
    var a=sbPdfAnahtar();
    if(SB_PDF.anahtar===a&&SB_PDF.blob)return SB_PDF.blob;
    await sbGorselYukle();
    var K=await sbPdfYukle(),b=sbPdfYap(K,sbBelge(),$('sb-kaynak').checked,SB.m.ad);
    SB_PDF.anahtar=a;SB_PDF.blob=b;return b;
  }
  function sbYerel(){return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());}
  var SB_IK={
    tam:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    indir:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    kapat:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    arti:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    eksi:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 12h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    ay:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    gunes:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  /* gece okuma: sayfalar koyu zeminde açık yazı (renkler korunur). Tercih saklanır; hiç seçilmediyse uygulamanın gece modu izlenir */
  var SB_GECE_A='lex-sb-gece';
  function sbGece(){var v=null;try{v=localStorage.getItem(SB_GECE_A);}catch(e){}return v===null?document.documentElement.classList.contains('mf-gece'):v==='1';}
  function sbGeceUygula(){
    var g=sbGece();document.documentElement.classList.toggle('sb-gece',g);
    var bs=document.querySelectorAll('[data-p="gece"],.sb-tam-u [data-t="gece"]');
    for(var i=0;i<bs.length;i++){bs[i].innerHTML=g?SB_IK.gunes:SB_IK.ay;bs[i].setAttribute('aria-pressed',g?'true':'false');bs[i].setAttribute('aria-label',g?'Gündüz okuma':'Gece okuma');bs[i].title=g?'Gündüz okuma':'Gece okuma';}
  }
  function sbGeceDegis(){try{localStorage.setItem(SB_GECE_A,sbGece()?'0':'1');}catch(e){}sbGeceUygula();}
  /* iki parmakla yakınlaştırma: hareket sırasında CSS ölçeği (akıcı), bırakınca sayfalar yeni boyutta keskin yeniden çizilir */
  function sbPinch(alan,hedef,bitti){
    var P=null;
    function m(t){var dx=t[0].clientX-t[1].clientX,dy=t[0].clientY-t[1].clientY;return Math.sqrt(dx*dx+dy*dy)||1;}
    function o(t){return {x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2};}
    alan.addEventListener('touchstart',function(e){
      if(e.touches.length!==2)return;var r=alan.getBoundingClientRect(),c=o(e.touches),h=hedef();if(!h)return;
      var hr=h.getBoundingClientRect();
      P={d0:m(e.touches),f:1,h:h,cx:c.x-r.left,cy:c.y-r.top,ox:c.x-hr.left,oy:c.y-hr.top};
      h.style.transformOrigin=P.ox+'px '+P.oy+'px';h.style.willChange='transform';
    },{passive:true});
    alan.addEventListener('touchmove',function(e){
      if(!P||e.touches.length!==2)return;e.preventDefault();
      P.f=Math.max(.4,Math.min(4,m(e.touches)/P.d0));P.h.style.transform='scale('+P.f+')';
    },{passive:false});
    function son(){
      if(!P)return;var Q=P;P=null;
      Q.h.style.transform='';Q.h.style.willChange='';
      if(Math.abs(Q.f-1)>.04)bitti(Q.f,Q.cx,Q.cy);
    }
    alan.addEventListener('touchend',function(e){if(e.touches.length<2)son();});
    alan.addEventListener('touchcancel',son);
  }
  /* PDF sayfalarını bir kaba tembel çizer (görünene yakın sayfalar çizilir, uzaklaşan boşaltılır). Söz: gözcü */
  async function sbSayfaDiz(doc,kap,kok,cssG,is,sayac){
    kap.innerHTML='';
    var dpr=Math.min(2.5,window.devicePixelRatio||1),p1=await doc.getPage(1),v1=p1.getViewport({scale:1}),cssY=Math.floor(cssG*v1.height/v1.width);
    var kutular=[];
    for(var i=1;i<=doc.numPages;i++){
      var d=document.createElement('div');d.className='sb-sayfa';d.style.width=cssG+'px';d.style.height=cssY+'px';d.setAttribute('data-s',i);d.setAttribute('aria-label','Sayfa '+i+' / '+doc.numPages);
      kap.appendChild(d);kutular.push(d);
    }
    var ciz=async function(d){
      if(d.getAttribute('data-c'))return;d.setAttribute('data-c','1');
      try{
        var pg=await doc.getPage(+d.getAttribute('data-s'));if(!is())return;
        var vp=pg.getViewport({scale:cssG*dpr/pg.getViewport({scale:1}).width});
        var c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
        await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;pg.cleanup();
        if(!is()||!d.getAttribute('data-c'))return;d.innerHTML='';d.appendChild(c);d.classList.add('hazir');
      }catch(e){d.removeAttribute('data-c');}
    };
    var bosalt=function(d){if(!d.getAttribute('data-c'))return;var c=d.querySelector('canvas');if(c){c.width=c.height=0;}d.innerHTML='';d.removeAttribute('data-c');d.classList.remove('hazir');};
    if(!window.IntersectionObserver){for(var k=0;k<kutular.length;k++)await ciz(kutular[k]);return null;}
    var g=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)ciz(e.target);else bosalt(e.target);});},{root:kok,rootMargin:'1200px 0px'});
    kutular.forEach(function(d){g.observe(d);});
    if(sayac){
      var gs=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&e.intersectionRatio>=0.35)sayac(+e.target.getAttribute('data-s'),doc.numPages);});},{root:kok,threshold:[0.35]});
      kutular.forEach(function(d){gs.observe(d);});
      return {disconnect:function(){g.disconnect();gs.disconnect();}};
    }
    return g;
  }
  async function sbSayfalariCiz(){
    var is=++SB_PDF.is,kap=$('sb-sayfalar');if(!kap)return;
    if(SB_PDF.gozcu){SB_PDF.gozcu.disconnect();SB_PDF.gozcu=null;}
    if(SB_PDF.doc){try{SB_PDF.doc.destroy();}catch(e){}SB_PDF.doc=null;}
    try{
      await new Promise(function(r){setTimeout(r,30);});if(is!==SB_PDF.is)return;
      var blob=await sbPdfBlob();if(is!==SB_PDF.is)return;
      var lib=await pdfjsYukle(),doc=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise;
      if(is!==SB_PDF.is){doc.destroy();return;}
      SB_PDF.doc=doc;SB_PDF.sayfa[sbPdfAnahtar()]=doc.numPages;
      var ss=$('sb-ss-'+sbOK());if(ss)ss.textContent=doc.numPages+' sayfa';
      kap=$('sb-sayfalar');if(!kap)return;
      SB_PDF.gozcu=await sbSayfaDiz(doc,kap,sbKay,Math.min(760,kap.clientWidth-24),function(){return is===SB_PDF.is;});
    }catch(e){var k2=$('sb-sayfalar');if(k2)k2.innerHTML='<p class="sb-pdf-m">PDF hazırlanamadı. İnternetsizken ilk kullanımda dosyalar inmemiş olabilir.</p>';}
  }
  /* tam ekran görüntüleyici: siyah zemin, sayfa sayacı, yakınlaştır/uzaklaştır, indir, kapat (Android geri tuşu da kapatır) */
  var SB_TAM={el:null,z:1,g:null,is:0};
  function sbTamKapat(geriden){
    if(!SB_TAM.el)return;
    if(SB_TAM.g){SB_TAM.g.disconnect();SB_TAM.g=null;}
    SB_TAM.is++;SB_TAM.el.remove();SB_TAM.el=null;document.documentElement.classList.remove('sb-tam-ac');
    if(!geriden&&window.LEX_GERI&&LEX_GERI.dus)LEX_GERI.dus('sb-tam');
  }
  async function sbTamCiz(cap){
    var el=SB_TAM.el;if(!el||!SB_PDF.doc)return;
    var is=++SB_TAM.is,gov=el.querySelector('.sb-tam-g'),kap=el.querySelector('.sb-tam-s');
    if(SB_TAM.g){SB_TAM.g.disconnect();SB_TAM.g=null;}
    var oran=gov.scrollHeight>gov.clientHeight?gov.scrollTop/(gov.scrollHeight-gov.clientHeight||1):0;
    var gen0=(kap.querySelector('.sb-sayfa')||{}).offsetWidth||0,ax=gov.scrollLeft+(cap?cap.x:gov.clientWidth/2),ay=gov.scrollTop+(cap?cap.y:gov.clientHeight/2);
    var gen=Math.floor(Math.min(gov.clientWidth-16,900)*SB_TAM.z);
    el.querySelector('.sb-tam-z').textContent=Math.round(SB_TAM.z*100)+'%';
    kap.classList.toggle('genis',SB_TAM.z>1);
    SB_TAM.g=await sbSayfaDiz(SB_PDF.doc,kap,gov,gen,function(){return is===SB_TAM.is&&!!SB_TAM.el;});
    if(gen0){var r=gen/gen0;gov.scrollLeft=Math.max(0,ax*r-(cap?cap.x:gov.clientWidth/2));gov.scrollTop=Math.max(0,ay*r-(cap?cap.y:gov.clientHeight/2));}   // parmakların altındaki nokta yerinde kalır
    else gov.scrollTop=oran*(gov.scrollHeight-gov.clientHeight);
    sbTamSayac();
  }
  function sbTamSayac(){
    var el=SB_TAM.el;if(!el)return;var gov=el.querySelector('.sb-tam-g'),c=el.querySelector('.sb-tam-n'),ss=gov.querySelectorAll('.sb-sayfa');if(!c||!ss.length)return;
    var cizgi=gov.scrollTop+gov.clientHeight*0.4,n=1;
    for(var i=0;i<ss.length;i++){if(ss[i].offsetTop<=cizgi)n=i+1;else break;}
    c.textContent=n+' / '+ss.length;
  }
  async function sbTamAc(z0){
    if(SB_TAM.el)return;
    if(!SB_PDF.doc){bildir('PDF hâlâ hazırlanıyor, biraz bekle.');return;}
    var el=document.createElement('div');el.className='sb-tam';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Odak Okuma tam ekran');
    el.innerHTML='<div class="sb-tam-u"><button type="button" data-t="kapat" aria-label="Kapat">'+SB_IK.kapat+'</button><div class="sb-tam-b"><b></b><small><span class="sb-tam-n">1 / '+SB_PDF.doc.numPages+'</span> · '+SB_AD[sbOK()]+'</small></div><button type="button" data-t="gece" aria-label="Gece okuma">'+(sbGece()?SB_IK.gunes:SB_IK.ay)+'</button><button type="button" data-t="indir" class="sb-tam-in" aria-label="PDF indir">'+SB_IK.indir+'</button></div>'+
      '<div class="sb-tam-g"><div class="sb-tam-s"></div></div>'+
      '<div class="sb-tam-a" role="group" aria-label="Yakınlaştırma"><button type="button" data-t="eksi" aria-label="Uzaklaştır">'+SB_IK.eksi+'</button><span class="sb-tam-z">100%</span><button type="button" data-t="arti" aria-label="Yakınlaştır">'+SB_IK.arti+'</button></div>';
    el.querySelector('.sb-tam-b b').textContent=sbBaslik().t;
    document.body.appendChild(el);SB_TAM.el=el;SB_TAM.z=z0>1?Math.min(3,z0):1;sbGeceUygula();document.documentElement.classList.add('sb-tam-ac');
    if(window.LEX_GERI&&LEX_GERI.ekle)LEX_GERI.ekle('sb-tam',function(){sbTamKapat(true);});
    el.addEventListener('click',function(e){
      var b=e.target.closest('button[data-t]');if(!b)return;var t=b.getAttribute('data-t');
      if(t==='kapat')sbTamKapat();
      else if(t==='indir')sbPdfIslem('indir',b);
      else if(t==='gece')sbGeceDegis();
      else{var z=SB_TAM.z,ad=[1,1.5,2,2.5,3],y=z;
        if(t==='arti'){for(var i=0;i<ad.length;i++)if(ad[i]>z+.01){y=ad[i];break;}}
        else{for(var j=ad.length-1;j>=0;j--)if(ad[j]<z-.01){y=ad[j];break;}}
        if(y!==z){SB_TAM.z=y;sbTamCiz();}}
    });
    /* çift dokunuş: %100 ↔ %200 */
    var son=0;el.querySelector('.sb-tam-g').addEventListener('click',function(){var n=Date.now();if(n-son<320){SB_TAM.z=SB_TAM.z>1?1:2;sbTamCiz();son=0;}else son=n;});
    el.addEventListener('keydown',function(e){if(e.key==='Escape')sbTamKapat();});
    sbPinch(el.querySelector('.sb-tam-g'),function(){return el.querySelector('.sb-tam-s');},function(f,cx,cy){
      var z=Math.max(1,Math.min(3,Math.round(SB_TAM.z*f*20)/20));if(Math.abs(z-SB_TAM.z)<.02)return;SB_TAM.z=z;sbTamCiz({x:cx,y:cy});
    });
    el.querySelector('.sb-tam-g').addEventListener('scroll',function(){if(!SB_TAM.r){SB_TAM.r=1;requestAnimationFrame(function(){SB_TAM.r=0;sbTamSayac();});}},{passive:true});
    el.querySelector('[data-t="kapat"]').focus();
    sbTamCiz();
  }
  /* İndir: paylaşım penceresi açmadan doğrudan kaydeder. Uygulamada İndirilenler › Lex Odak klasörüne, web'de tarayıcının indirilenlerine. */
  /* düğme kendi durumunu gösterir: dönen halka (hazırlanıyor) → yeşil tik (indirildi) / kırmızı (olmadı), 2,5 sn sonra eski hâline döner */
  var SB_DK={
    tik:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hata:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 7v6M12 16.8v.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  function sbDugmeDurum(btn,d){
    if(!btn)return;
    if(btn._eski===undefined){btn._eski=btn.innerHTML;btn._al=btn.getAttribute('aria-label')||'';}
    clearTimeout(btn._t);btn.classList.remove('calisiyor','tamam','hata');
    var yazili=/<span>/.test(btn._eski),dz=function(ik,t,al){btn.innerHTML=ik+(yazili?'<span>'+t+'</span>':'');btn.setAttribute('aria-label',al);};
    if(d==='calis'){btn.classList.add('calisiyor');dz('<i class="sb-dn" aria-hidden="true"></i>','Hazırlanıyor','PDF hazırlanıyor');}
    else if(d==='tamam'){btn.classList.add('tamam');dz(SB_DK.tik,'İndirildi','PDF indirildi');}
    else if(d==='hata'){btn.classList.add('hata');dz(SB_DK.hata,'Olmadı','PDF indirilemedi');}
    if(d==='tamam'||d==='hata'||!d){
      var geri=function(){btn.classList.remove('calisiyor','tamam','hata');btn.innerHTML=btn._eski;btn.setAttribute('aria-label',btn._al);btn._eski=undefined;};
      if(d)btn._t=setTimeout(geri,2500);else geri();
    }
  }
  async function sbPdfIslem(p,btn){
    if(p!=='indir')return;
    if(btn){if(btn.disabled)return;btn.disabled=true;}
    sbDugmeDurum(btn,'calis');
    var ok=false;
    try{
      var blob;try{blob=await sbPdfBlob();}catch(e){bildir('PDF hazırlanamadı.',true);return;}
      var ad=guvenliAd({ad:sbBaslik().dosya+' - Odak Okuma '+SB_AD[sbOK()].toLocaleLowerCase('tr'),tur:'pdf'}).replace(/\.pdf$/i,'')+'.pdf';
      if(sbYerel()&&window.LEX_DOSYA_KAYDET){
        try{var k=await window.LEX_DOSYA_KAYDET(blob,ad);ok=true;bildir('PDF indirildi · '+k.yol);}
        catch(e){
          // klasöre yazılamadı: nedenini söyle, paylaşım penceresiyle kaydetme yolu açılır (Dosyalarım/Drive'a kaydet)
          var neden=nedenKisa(e);bildir('Kaydedilemedi ('+neden+'). Paylaş ile gönderebilirsin.',true);
          var so2=await window.LEX_DOSYA(blob,ad,'application/pdf',null,{baslik:sbBaslik().t+' - Odak Okuma'});
          if(so2==='paylasildi')ok=true;
          else if(so2==='iptal')ok=null;
          else bildir('PDF kaydedilemedi'+(neden?' ('+neden+')':'')+'.',true);
        }
      }else{
        var so=await window.LEX_DOSYA(blob,ad,'application/pdf',null,{baslik:sbBaslik().t+' - Odak Okuma',indir:true});
        if(so==='indirildi'||so==='paylasildi'){ok=true;bildir('PDF indirildi.');}
        else if(so==='hata')bildir('PDF kaydedilemedi.',true);
        else ok=null;   // kullanıcı vazgeçti: hata gösterme
      }
    }finally{sbDugmeDurum(btn,ok?'tamam':ok===null?null:'hata');if(btn)btn.disabled=false;}
  }
  async function sbPdfKaydet(){
    if(!SB||!SB.m.sablon||sbPdfCalisiyor)return;
    sbNotYaz();
    var m=SB.m,btn=$('sb-pdf-git'),eski=btn._yazi||(btn._yazi=btn.textContent),sonT='';
    sbPdfCalisiyor=true;btn.disabled=true;btn.textContent='Hazırlanıyor…';
    try{
      var K=await sbPdfYukle(),blob=sbPdfYap(K,sbBelge(),$('sb-kaynak').checked,m.ad);
      var ad=guvenliAd({ad:sbBaslik().dosya+' - şablon',tur:'pdf'}).replace(/\.pdf$/i,'')+'.pdf';
      var so=await window.LEX_DOSYA(blob,ad,'application/pdf',null,{baslik:sbBaslik().t+' - Odak Okuma',indir:true});
      if(so==='indirildi'){bildir('PDF indirildi.');sonT='İndirildi ✓';}
      else if(so==='paylasildi')sonT='Kaydedildi ✓';
      else if(so==='hata'){bildir('PDF kaydedilemedi.',true);sonT='Olmadı';}
    }catch(e){bildir('PDF hazırlanamadı. İnternetsizken ilk kullanımda dosyalar inmemiş olabilir.',true);sonT='Olmadı';}
    finally{sbPdfCalisiyor=false;btn.disabled=false;btn.textContent=sonT||eski;if(sonT)setTimeout(function(){btn.textContent=eski;},2500);}
  }
  (function(){
    var kb=$('sb-kaynak');
    try{kb.checked=localStorage.getItem(SB_KAY)!=='0';}catch(e){kb.checked=true;}
    kb.addEventListener('change',function(){try{localStorage.setItem(SB_KAY,kb.checked?'1':'0');}catch(e){}});
    $('sb-pay').addEventListener('click',function(){var p=$('sb-paybar');p.hidden=!p.hidden;this.setAttribute('aria-expanded',p.hidden?'false':'true');});
    $('sb-pay-git').addEventListener('click',sbPaylas);
    $('sb-pdf-git').addEventListener('click',sbPdfKaydet);
    sbGeceUygula();
    /* panelde iki parmakla açınca tam ekran görüntüleyici o yakınlıkta açılır */
    if(sbKay)sbPinch(sbKay,function(){var k=$('sb-sayfalar');return k&&k.querySelector('.sb-sayfa')?k:null;},function(f){if(f>1.08)sbTamAc(f);});
  })();

  (function(){
    var raf=$('kt-raf'),w=0,t=0;if(!raf)return;
    function yokla(){var n=raf.clientWidth,d=!!n&&n!==w;if(d){w=n;dolgu();}kbSigdir(d);}   /* genişlik değişmediyse ve hepsi sığdırılmışsa (sekmeye dönüş) yeniden okunmaz */
    if(window.ResizeObserver)new ResizeObserver(function(){clearTimeout(t);t=setTimeout(yokla,60);}).observe(raf);
    else window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(yokla,120);});
  })();
  // ---------- dışa açılan ----------
  window.LEX_KUT=function(){
    if(G)return;
    if(st.yuklu){ciz();return;}   /* liste bellekte güncel: veritabanını baştan okuma */
    return yenile();   /* yükleme ekranı (js/29-acilis.js) bitişi bekler */
  };
  if(window.indexedDB)yenile();else ciz();
})();
