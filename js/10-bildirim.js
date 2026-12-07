// ---- Ayarlar sayfası (çalışma ekranındaki dişli): bildirimler + okuma + gece modu ----
(function(){
  function $(i){return document.getElementById(i);}
  var p=$('ayar-p'),b=$('pm-ayar');if(!p||!b)return;
  function esitle(){var g=$('ayar-gece');if(g)g.checked=document.documentElement.classList.contains('mf-gece');}
  function ac(){esitle();p.classList.add('acik');requestAnimationFrame(function(){requestAnimationFrame(function(){p.classList.add('gor');});});
    if(window.LEX_GERI)window.LEX_GERI.ekle('ayar-p',function(){kapat(true);});}
  function kapat(geriden){if(!p.classList.contains('acik'))return;p.classList.remove('gor');setTimeout(function(){p.classList.remove('acik');},280);if(!geriden&&window.LEX_GERI)window.LEX_GERI.dus('ayar-p');}
  window.LEX_AYAR_AC=ac;
  b.addEventListener('click',ac);
  var l=$('bld-ac-link');if(l)l.addEventListener('click',ac);
  p.addEventListener('click',function(e){if(e.target===p)kapat();});
  $('ayar-tamam').addEventListener('click',function(){kapat();});
  $('ayar-gece').addEventListener('change',function(){var t=$('tema');if(t)t.click();setTimeout(esitle,0);});
  $('ayar-okuma').addEventListener('click',function(){kapat();setTimeout(function(){var y=$('yazi-btn');if(y)y.click();},300);});
  /* sürüm numarası (sw.js içindeki lex-odak-vNNN) + gizli anahtar: sürüm yazısına 11 kez hızlı dokununca Deneme modu doğrudan
     açılır/kapanır (görünür düğme yok). Deneme modu (localStorage lex-deneme): Ufuk'ta son rütbe ve maskot (kayda yazılmaz), sayaçta 1 dk */
  (function(){
    var e=$('ayar-surum');if(!e)return;
    function acik(){try{return localStorage.getItem('lex-deneme')==='1';}catch(x){return false;}}
    var no='';
    var rb=$('ayar-rapor');
    function yaz(){e.textContent=no?('Sürüm '+no+(acik()?' · deneme modu':'')):(acik()?'Deneme modu':'Sürüm');
      if(rb){rb.style.display=acik()?'':'none';var n=window.LEX_OLCUM?LEX_OLCUM.sayi():0;rb.textContent='Performans raporunu kopyala'+(n?' ('+n+' geçiş)':'');}}
    /* rapor düğmesi yalnız Deneme modunda görünür (display ile; hidden niteliği sınıf stilince eziliyor) */
    if(rb)rb.addEventListener('click',function(){var t=window.LEX_OLCUM?LEX_OLCUM.rapor():'Ölçüm yok';
      function oldu(){rb.textContent='Kopyalandı. Sohbete yapıştırabilirsin.';setTimeout(yaz,2600);}
      function eski(){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(x){}document.body.removeChild(ta);oldu();}
      try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(oldu,eski);else eski();}catch(x){eski();}});
    b.addEventListener('click',yaz);
    yaz();
    fetch('sw.js',{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){var m=t.match(/lex-odak-v(\d+)/);if(m){no=m[1];yaz();}}).catch(function(){});
    var n=0,t=0,yz=0;
    e.addEventListener('click',function(){var s=Date.now();n=s-t<1000?n+1:1;t=s;if(n<11)return;n=0;
      var ac=!acik();try{if(ac)localStorage.setItem('lex-deneme','1');else localStorage.removeItem('lex-deneme');}catch(x){}
      try{window.dispatchEvent(new Event('lex-deneme-degisti'));window.dispatchEvent(new Event('lex-sinif-degisti'));}catch(x){}
      clearTimeout(yz);e.textContent=ac?'Deneme modu açıldı: sayaçta 1 dk, Ufuk\'ta son rütbe':'Deneme modu kapandı';yz=setTimeout(yaz,2600);});
  })();
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&p.classList.contains('acik'))kapat();});
})();
// ================= YEREL BİLDİRİMLER (yalnız Android uygulaması; sunucu/Firebase yok) =================
// Motor: önümüzdeki 10 gün x 2 slot (ara 17:00 / akşam 21:00, Pazar akşamı haftalık rapor) içerik şimdi hesaplanıp planlanır;
// gelecek günler için "ek çalışma yok" varsayılır. Uygulama açılışı/dönüşü, oturum kaydı, program/ayar değişimi ve gün değişiminde yeniden planlanır.
(function(){
  var LN=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
  function $(i){return document.getElementById(i);}
  var kart=$('bld-kart');
  if(!LN){ // web: pasif ama kart bilgi verir
    if(kart){kart.hidden=false;var l=$('bld-liste');if(l)l.hidden=true;var w=$('bld-web');if(w)w.hidden=false;var al=kart.querySelectorAll('.bld-yalniz');for(var q=0;q<al.length;q++)al[q].hidden=true;}
    return;
  }
  var K='lex-bildirim',KANAL='calisma',KANAL_G='gunluk',GUN_SAYI=10,TURLAR=['ara','aksam'];
  var GUNLER=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
  var PLATFORM=(function(){try{return window.Capacitor.getPlatform?window.Capacitor.getPlatform():'android';}catch(e){return 'android';}})();
  function oku(k,v){try{var x=localStorage.getItem(k);return x?JSON.parse(x):v;}catch(e){return v;}}
  function saatGecerli(s){return typeof s==='string'&&/^\d{1,2}:\d{2}$/.test(s);}
  function iki(n){return (n<10?'0':'')+n;}
  function saatAyir(s){var p=String(s).split(':');return [Math.min(23,Math.max(0,+p[0]||0)),Math.min(59,Math.max(0,+p[1]||0))];}
  function saatStr(s){var p=saatAyir(s);return iki(p[0])+':'+iki(p[1]);}
  // ---- ayarlar (v2): ara/aksam iki günlük slot; eski tek 'gunluk' ayarı yeni varsayılanlara taşınır, ana anahtar durumu korunur ----
  function ayarOku(){
    var a=oku(K,null),eski=a&&a.v!==2;
    if(!a)a={};
    var o={v:2,acik:eski?!!a.acik:(a.acik!==false),
      ara:{acik:!(a.ara&&a.ara.acik===false),saat:(a.ara&&saatGecerli(a.ara.saat))?a.ara.saat:'17:00'},
      aksam:{acik:!(a.aksam&&a.aksam.acik===false),saat:(a.aksam&&saatGecerli(a.aksam.saat))?a.aksam.saat:'21:00'},
      sinav:{acik:!(a.sinav&&a.sinav.acik===false)},program:{acik:!!(a.program&&a.program.acik)},
      sor:{n:(a.sor&&+a.sor.n)||0,son:(a.sor&&+a.sor.son)||0}};
    return o;}
  function ayarYaz(a){try{localStorage.setItem(K,JSON.stringify(a));}catch(e){}}
  // ---- veri yardımcıları ----
  function gunAnahtar(t){var x=new Date(t);return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate();}
  function gunSaat(off,h,m){var t=new Date();t.setHours(0,0,0,0);t.setDate(t.getDate()+off);t.setHours(h,m,0,0);return t;}
  function dersAd(x){return /^(TYT|AYT) Matematik$/.test(x)?'Matematik':x;}
  function programOku(){var pr=oku('mf-program',null),g=(pr&&Array.isArray(pr.g))?pr.g:[];var o=[];for(var i=0;i<7;i++)o.push(Array.isArray(g[i])?g[i].filter(function(x){return x&&x.ders&&+x.dk>0;}):[]);return o;}
  function programGun(off){var i=(gunSaat(off,12,0).getDay()+6)%7;return programOku()[i];}
  function dersListe(l){return l.map(function(o){return o.ders;}).filter(function(x,i,a){return x&&a.indexOf(x)===i;}).slice(0,4).join(', ');}
  function sinavAd(x){var d=x.ders||'',t=(x.tur&&x.tur!=='Diğer')?x.tur:'';return (d+(d&&t?' ':'')+t)||'Sınav';}
  function kayitGun(k,t){return k[gunAnahtar(t)]||null;}
  function calisDk(k,t){var b=kayitGun(k,t);return b?(+b.dk||0):0;}
  function dersDk(k,t,ders){var b=kayitGun(k,t),s=0,z;if(b&&b.d)for(z in b.d)if(dersAd(z)===ders)s+=(+b.d[z]||0);return s;}
  function bugunCalisti(){var k=oku('pm-kayit',{}),b=kayitGun(k,Date.now());return !!(b&&(b.dk>0||b.p>0));}
  function seriHesap(k){ // bugün çalıştıysa bugünden, çalışmadıysa dünden geriye ardışık gün
    var t=new Date();t.setHours(12,0,0,0);if(calisDk(k,t)<=0)t.setDate(t.getDate()-1);
    var n=0;while(calisDk(k,t)>0&&n<400){n++;t.setDate(t.getDate()-1);}return n;}
  function tohum(t,slot){return ((t.getFullYear()*372+(t.getMonth()+1)*31+t.getDate())*2+slot)>>>0;}
  // slot içeriği için veri: gelecek günlerde pm-kayit'te kayıt olmadığından "ek çalışma yok" kendiliğinden sağlanır
  function veriKur(off,slot){
    var k=oku('pm-kayit',{}),pg=programOku(),T=gunSaat(off,12,0),idx=(T.getDay()+6)%7,i,j,t;
    var varMi=pg.some(function(x){return x.length;});
    var hb=new Date(T);hb.setDate(hb.getDate()-idx);
    var plan=0,yap=0,top=0,plD={},stD={},gunPlan=0,dersler=[];
    pg[idx].forEach(function(o){gunPlan+=+o.dk;if(dersler.indexOf(o.ders)<0)dersler.push(o.ders);});
    for(i=0;i<=idx;i++){
      t=new Date(hb);t.setDate(t.getDate()+i);top+=calisDk(k,t);
      pg[i].forEach(function(o){var y=dersDk(k,t,dersAd(o.ders));plan+=+o.dk;yap+=Math.min(+o.dk,y);plD[o.ders]=(plD[o.ders]||0)+(+o.dk);});
      var b=kayitGun(k,t);if(b&&b.d){for(var z in b.d){var dn=dersAd(z);stD[dn]=(stD[dn]||0)+(+b.d[z]||0);}}
    }
    var geride=Object.keys(plD).filter(function(d){return plD[d]-(stD[d]||0)>=30;}).sort(function(a,b){return (plD[b]-(stD[b]||0))-(plD[a]-(stD[a]||0));}).slice(0,3);
    var enCok=null,em=0;Object.keys(stD).forEach(function(d){if(stD[d]>em){em=stD[d];enCok=d;}});
    var gec=0;for(i=1;i<=7;i++){t=new Date(hb);t.setDate(t.getDate()-i);gec+=calisDk(k,t);}
    var v={program:varMi,planDk:gunPlan,calisDk:off===0?calisDk(k,T):0,dersler:dersler,
      haftaPlanDk:plan,haftaCalisDk:Math.round(top),uyum:plan?Math.round(yap*100/plan):null,
      geride:varMi?geride:[],enCok:enCok,gecenHaftaDk:Math.round(gec),gunAd:GUNLER[idx],tohum:tohum(T,slot),
      gun:off,calisti:off===0?calisDk(k,T)>0:false};
    if(off===0)v.seri=seriHesap(k);
    return v;
  }
  // ---- metin: 27-bildirim-metin.js; yoksa en küçük yedek ----
  function yedekUret(tur,v){
    var b;
    if(tur==='hafta')b='Bu hafta '+Math.round(v.haftaCalisDk||0)+' dk çalıştın'+(v.uyum!=null?' (programın %'+v.uyum+"'i)":'')+'. Yeni haftaya hazır mısın?';
    else if(!v.program)b='Kendine bir haftalık program kur; hazır şablonlardan seçebilirsin.';
    else if(v.calisDk>0)b='Bugün '+Math.round(v.calisDk)+' dk çalıştın. Devam!';
    else b='Bugün henüz çalışmadın.'+(v.dersler&&v.dersler.length?' Programında: '+v.dersler.slice(0,4).join(', ')+'.':' Kısa bir odak oturumu yeter.');
    return {title:'Lex Odak ⚖️',body:b};}
  function icerik(tur,v){var r=null;try{if(window.LEX_BLD_METIN&&window.LEX_BLD_METIN.uret)r=window.LEX_BLD_METIN.uret(tur,v);}catch(e){}
    if(!r||!r.body)r=yedekUret(tur,v);return {title:r.title||'Lex Odak ⚖️',body:r.body};}
  function gunlukBildirim(id,tur,v,at){
    var m=icerik(tur,v),n={id:id,title:m.title,body:m.body,channelId:KANAL_G,schedule:{at:at,allowWhileIdle:true},
      isExactNotification:false,isExactMandatory:false,extra:{lex:'gunluk',tur:tur,hedef:v.program?'takip':'sablon'}};
    if(tur==='hafta'||m.body.length>60)n.largeBody=m.body;
    return n;}
  // ---- planlama ----
  var GUNLUK_ID=4000,PROGRAM_ID=2000,SINAV_ID=3000,ESKI_GUNLUK=1000;
  function hepsiIdler(){var l=[],i;for(i=0;i<7;i++){l.push({id:ESKI_GUNLUK+i});l.push({id:PROGRAM_ID+i});}for(i=0;i<100;i++)l.push({id:SINAV_ID+i});for(i=0;i<GUN_SAYI*2;i++)l.push({id:GUNLUK_ID+i});return l;}
  function kendiMi(id){return (id>=1000&&id<1007)||(id>=2000&&id<2007)||(id>=3000&&id<3100)||(id>=4000&&id<4020);}
  function planla(){
    var a=ayarOku(),simdi=Date.now()+10000,liste=[],i,s;
    if(!a.acik)return liste;
    function ekle(n){if(n.schedule.at.getTime()>simdi)liste.push(n);}
    function basit(id,at,baslik,govde){ekle({id:id,title:baslik,body:govde,channelId:KANAL,schedule:{at:at,allowWhileIdle:true},isExactNotification:false,isExactMandatory:false});/* tam zamanlı alarm yok: SCHEDULE_EXACT_ALARM istenmez */}
    // günlük: 10 gün x 2 slot
    for(i=0;i<GUN_SAYI;i++){
      var pazar=((gunSaat(i,12,0).getDay()+6)%7)===6;
      for(s=0;s<2;s++){
        var tn=TURLAR[s],ay=a[tn];if(!ay.acik)continue;
        var sd=saatAyir(ay.saat),at=gunSaat(i,sd[0],sd[1]);
        if(at.getTime()<=simdi)continue;
        var tur=(tn==='aksam'&&pazar)?'hafta':tn;
        ekle(gunlukBildirim(GUNLUK_ID+i*2+s,tur,veriKur(i,s),at));
      }
    }
    // saatli program dersi: 10 dk önce (7 gün)
    if(a.program.acik)for(i=0;i<7;i++){
      var pg=programGun(i);
      var zamanli=pg.filter(function(o){return o&&saatGecerli(o.saat);}).sort(function(x,y){var p=saatAyir(x.saat),q=saatAyir(y.saat);return p[0]*60+p[1]-q[0]*60-q[1];});
      if(zamanli.length){var f=zamanli[0],fs=saatAyir(f.saat),ft=gunSaat(i,fs[0],fs[1]);ft.setMinutes(ft.getMinutes()-10);
        basit(PROGRAM_ID+i,ft,'Lex Odak ⚖️','Programına göre '+iki(fs[0])+':'+iki(fs[1])+"'de "+f.ders+' var.');}
    }
    // sınavlar (iOS'ta toplam bekleyen <=64 için kısıtlı)
    if(a.sinav.acik){
      var sl=oku('lex-sinavlar',[]);if(!Array.isArray(sl))sl=[];
      var b=new Date();b.setHours(0,0,0,0);
      var gel=sl.map(function(x){var q=String(x.tarih||'').split('-'),t=new Date(+q[0],+q[1]-1,+q[2]);return {ad:sinavAd(x),t:t,id:x.id};})
        .filter(function(x){return !isNaN(x.t.getTime())&&x.t>=b;}).sort(function(x,y){return x.t-y.t;}).slice(0,PLATFORM==='ios'?15:50);
      gel.forEach(function(x,n){
        var d3=new Date(x.t);d3.setDate(d3.getDate()-3);d3.setHours(19,0,0,0);
        var d1=new Date(x.t);d1.setDate(d1.getDate()-1);d1.setHours(19,0,0,0);
        basit(SINAV_ID+n*2,d3,'Sınav yaklaşıyor',x.ad+' sınavına 3 gün kaldı.');
        basit(SINAV_ID+n*2+1,d1,'Sınav yaklaşıyor','Yarın '+x.ad+' sınavın var — kısa bir tekrar?');
      });
    }
    return liste;
  }
  window.LEX_BLD_PLAN=planla; // test/hata ayıklama
  var sira=Promise.resolve();
  function izinDurum(){return Promise.resolve().then(function(){return LN.checkPermissions();}).then(function(r){return (r&&r.display)||'prompt';},function(){return 'denied';});}
  function yenile(){sira=sira.then(function(){return isle();}).catch(function(){});return sira;}
  function isle(){
    return izinDurum().then(function(d){
      var liste=d==='granted'?planla():[];
      return Promise.resolve().then(function(){return LN.getPending();}).then(function(r){
          return ((r&&r.notifications)||[]).filter(function(n){return kendiMi(+n.id);}).map(function(n){return {id:+n.id};});
        },function(){return hepsiIdler();})
        .then(function(ids){return ids.length?LN.cancel({notifications:ids}):null;})
        .then(function(){return liste.length?LN.schedule({notifications:liste}):null;});
    });
  }
  var yT=0;function gecikmeliYenile(){clearTimeout(yT);yT=setTimeout(yenile,700);}
  // ---- kanallar ----
  function kanalAc(){
    if(PLATFORM!=='android'||!LN.createChannel)return Promise.resolve();
    return Promise.resolve(LN.createChannel({id:KANAL_G,name:'Günlük hatırlatmalar',description:'Öğleden sonra ve akşam çalışma özeti, haftalık rapor',importance:3,visibility:1})).catch(function(){})
      .then(function(){return LN.createChannel({id:KANAL,name:'Sınav ve program hatırlatmaları',description:'Sınav yaklaşırken ve programdaki ders saatinden önce',importance:3,visibility:1});}).catch(function(){});}
  function izinIste(){return izinDurum().then(function(d){
    if(d==='granted')return true;
    return Promise.resolve(LN.requestPermissions()).then(function(q){return !!(q&&q.display==='granted');});
  }).catch(function(){return false;});}
  // ---- bildirime dokunma ----
  var bekleyenHedef=null,yonT=0;
  function yonlendir(h){bekleyenHedef=h;var n=0;clearInterval(yonT);
    yonT=setInterval(function(){n++;
      var hazir=h==='sablon'?(window.MF_SB_AC&&window.MF_SAYFA):window.MF_SAYFA;
      if(hazir){clearInterval(yonT);bekleyenHedef=null;try{if(h==='sablon')window.MF_SB_AC();else window.MF_SAYFA('program');}catch(e){}}
      else if(n>60){clearInterval(yonT);}
    },250);}
  window.LEX_BLD_YONLENDIR=yonlendir;
  try{var p=LN.addListener&&LN.addListener('localNotificationActionPerformed',function(e){
    try{if(window.LEX_ACILIS_BILDIRIM)window.LEX_ACILIS_BILDIRIM();}catch(_){}
    var x=e&&e.notification&&e.notification.extra;
    if(x&&x.lex==='gunluk')yonlendir(x.hedef==='sablon'?'sablon':'takip');
  });if(p&&p.catch)p.catch(function(){});}catch(e){}
  // ---- izin ön kartı (ilk odak oturumundan / program kurulduktan sonra) ----
  var onKart=null;
  function izinAni(){
    var a=ayarOku();if(!a.acik||onKart)return;
    var gec=Date.now()-a.sor.son;
    if(!(a.sor.n===0||(a.sor.n===1&&gec>3*864e5)))return;
    izinDurum().then(function(d){
      if(d==='granted'||d==='denied')return;
      a=ayarOku();if(onKart)return;
      a.sor.n+=1;a.sor.son=Date.now();ayarYaz(a);
      var el=document.createElement('div');el.className='bld-on';el.setAttribute('role','dialog');el.setAttribute('aria-label','Günlük hatırlatma izni');
      el.innerHTML='<b>Günlük hatırlatma ister misin?</b><p>'+saatStr(a.ara.saat)+" ve "+saatStr(a.aksam.saat)+"'de günün kısa bir özeti gelir; Pazar akşamı haftalık rapor. Bildirimler telefonunda planlanır, hiçbir veri gönderilmez.</p><div><button type=\"button\" class=\"bld-on-h\">İzin ver</button><button type=\"button\" class=\"bld-on-k\">Şimdi değil</button></div>";
      document.body.appendChild(el);onKart=el;
      function kapat(){if(el.parentNode)el.parentNode.removeChild(el);onKart=null;}
      el.querySelector('.bld-on-k').addEventListener('click',kapat);
      el.querySelector('.bld-on-h').addEventListener('click',function(){kapat();
        izinIste().then(function(ok){ if(ok){return kanalAc().then(yenile).then(function(){if(window.MF_TOAST)window.MF_TOAST('Günlük hatırlatmalar açıldı.');});}});
      });
    });
  }
  function mesgulMu(){return !!document.querySelector('#pm-not.acik,#alarm.acik,#pm-curu.acik,#pm-dnm.acik,.pm-sheet.acik,body.lv-odak');}
  var aniT=0;function izinAniGec(){var n=0;clearTimeout(aniT);(function dene(){aniT=setTimeout(function(){if(mesgulMu()&&++n<40)return dene();if(!mesgulMu())izinAni();},1800);})();}
  // ---- arayuz ----
  function mesaj(t){var m=$('bld-mesaj');if(m)m.textContent=t||'';}
  var YONERGE="Bildirim izni kapalı. Telefon Ayarlar › Uygulamalar › Lex Odak › Bildirimler bölümünden açabilirsin.";
  function ciz(){
    var a=ayarOku();
    $('bld-ana').checked=a.acik;$('bld-ic').hidden=!a.acik;
    TURLAR.forEach(function(t){var id=t==='ara'?'ara':'aks';
      $('bld-'+id).checked=a[t].acik;$('bld-'+id+'-s').value=saatStr(a[t].saat);$('bld-'+id+'-k').hidden=!a[t].acik;});
    $('bld-sin').checked=a.sinav.acik;$('bld-prg').checked=a.program.acik;
    izinDurum().then(function(d){var iz=$('bld-izin');if(!iz)return;var goster=a.acik&&d!=='granted';iz.hidden=!goster;
      if(goster)$('bld-izin-m').textContent=(d==='denied')?YONERGE:'Bildirim izni henüz verilmedi; izin verince hatırlatmalar başlar.';});
  }
  function kaydetYenile(a){ayarYaz(a);ciz();yenile();}
  if(kart){
    kart.hidden=false;
    var an=$('bld-android');if(an)an.hidden=(PLATFORM!=='android');
    $('bld-ana').addEventListener('change',function(){
      var a=ayarOku(),acik=this.checked;mesaj('');
      if(!acik){a.acik=false;kaydetYenile(a);return;}
      var kutu=this;
      izinIste().then(function(ok){
        a=ayarOku();a.acik=true;
        if(!ok){ayarYaz(a);ciz();mesaj(YONERGE);return;}
        kanalAc().then(function(){kaydetYenile(a);});
      });
    });
    $('bld-izin-b').addEventListener('click',function(){mesaj('');izinIste().then(function(ok){if(ok)kanalAc().then(function(){ciz();yenile();});else{ciz();mesaj(YONERGE);}});});
    [['ara','ara'],['aks','aksam']].forEach(function(p){
      $('bld-'+p[0]).addEventListener('change',function(){var a=ayarOku();a[p[1]].acik=this.checked;kaydetYenile(a);});
      $('bld-'+p[0]+'-s').addEventListener('change',function(){var a=ayarOku();if(this.value)a[p[1]].saat=this.value;kaydetYenile(a);});
    });
    $('bld-sin').addEventListener('change',function(){var a=ayarOku();a.sinav.acik=this.checked;kaydetYenile(a);});
    $('bld-prg').addEventListener('change',function(){var a=ayarOku();a.program.acik=this.checked;kaydetYenile(a);});
    $('bld-den').addEventListener('click',function(){var bt=this;bt.disabled=true;
      izinIste().then(function(ok){if(!ok){mesaj(YONERGE);return;}
        return kanalAc().then(function(){
          var pazar=new Date().getDay()===0,v=veriKur(0,1);
          return LN.schedule({notifications:[gunlukBildirim(999,pazar?'hafta':'aksam',v,new Date(Date.now()+5000))]});
        }).then(function(){mesaj('Örnek bildirim 5 saniye içinde gelecek.');});
      }).catch(function(){mesaj('Örnek bildirim gönderilemedi.');}).then(function(){setTimeout(function(){bt.disabled=false;},5000);});});
    ciz();
  }
  // ---- kancalar ----
  window.LEX_BILDIRIM_YENILE=function(kaynak){yenile();if(kaynak==='program'&&programOku().some(function(x){return x.length;}))izinAniGec();};
  window.LEX_BILDIRIM_CALISTI=function(){yenile();izinAniGec();}; // oturum kaydedildi: bugünün içeriği değişti
  // açılış + geri dönüş + gün değişimi
  if(ayarOku().acik)kanalAc().then(yenile);
  var sonGun=gunAnahtar(Date.now());
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&ayarOku().acik){sonGun=gunAnahtar(Date.now());gecikmeliYenile();}});
  try{var AP=window.Capacitor.Plugins.App;if(AP&&AP.addListener){var pr2=AP.addListener('resume',function(){if(ayarOku().acik){sonGun=gunAnahtar(Date.now());gecikmeliYenile();}});if(pr2&&pr2.catch)pr2.catch(function(){});}}catch(e){}
  setInterval(function(){var g=gunAnahtar(Date.now());if(g!==sonGun){sonGun=g;if(ayarOku().acik)yenile();}},300000);
})();
