// ================= LEX ODAK: DERSLER, SINAV TAKVİMİ, ORTALAMA =================
(function(){
  var $=function(id){return document.getElementById(id);};
  function oku(k,v){try{var x=localStorage.getItem(k);return x?JSON.parse(x):v;}catch(e){return v;}}
  function yaz(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function esc(x){return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function ac(p){p.classList.add('acik');requestAnimationFrame(function(){requestAnimationFrame(function(){p.classList.add('gor');});});}
  function kapat(p){p.classList.remove('gor');setTimeout(function(){p.classList.remove('acik');},280);}
  function cipler(kap,liste,secili,tik,coklu){var k=$(kap);k.innerHTML='';liste.forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x[1];
    var on=coklu?secili.indexOf(x[0])>=0:secili===x[0];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.addEventListener('click',function(){tik(x[0]);});k.appendChild(b);});}
  [].forEach.call(document.querySelectorAll('#lex-sn-p,#lex-dr-p'),function(p){p.addEventListener('click',function(e){if(e.target===p&&p.id!=='lex-dr-p')kapat(p);});});

  // ---------- okul seçimi ----------
  var OKULLAR=[],OKSOZ=window.LEX_VERI('okul').then(function(v){OKULLAR=v||[];},function(){});
  var PALET=['rgb(142 27 51)','rgb(31 78 156)','rgb(15 122 92)','rgb(178 94 9)','rgb(91 42 134)','rgb(29 111 140)','rgb(156 47 110)','rgb(74 90 30)','rgb(163 58 28)','rgb(46 63 143)'];
  function renkOf(ad){var h=0;for(var i=0;i<ad.length;i++)h=(h*31+ad.charCodeAt(i))>>>0;return PALET[h%PALET.length];}
  function rozResim(o){var r=oku('lex-okul-resim',null);return o&&r&&r.v&&r.ad===o.ad&&String(r.v).indexOf('data:image/')===0?r.v:'';}
  function rozet(o,kucuk,resimli){var v=resimli?rozResim(o):'';if(v)return '<i class="lex-roz'+(kucuk?' k':'')+' resim" style="background-image:url('+v+')" aria-hidden="true"></i>';return '<i class="lex-roz'+(kucuk?' k':'')+(o.kisa.length>4?' u':'')+'" style="background:'+renkOf(o.ad)+'" aria-hidden="true">'+esc(o.kisa)+'</i>';}
  function norm(x){return String(x).toLocaleLowerCase('tr').replace(/[ıİ]/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/â/g,'a').replace(/î/g,'i').replace(/û/g,'u');}
  var op=$('lex-ok-p'),okIlk=false,okMod='sehir',okSehir='';
  window.LEX_OKUL=function(){var o=oku('lex-okul',null);return o&&o.ad?o:null;};
  var HK_OZEL={'İhsan Doğramacı Bilkent Üniversitesi':'Bilkent Hukuk','TOBB Ekonomi ve Teknoloji Üniversitesi':'TOBB ETÜ Hukuk','Bolu Abant İzzet Baysal Üniversitesi':'Abant İzzet Baysal Hukuk','Tekirdağ Namık Kemal Üniversitesi':'Namık Kemal Hukuk','Fatih Sultan Mehmet Vakıf Üniversitesi':'FSM Hukuk','Uluslararası Final Üniversitesi':'Final Hukuk','Uluslararası Kıbrıs Üniversitesi':'Kıbrıs Hukuk (UKÜ)'};
  window.LEX_HUKUK_AD=function(o){if(!o||!o.ad)return '';return HK_OZEL[o.ad]||(o.ad.replace(/\s+Üniversitesi$/,'')+' Hukuk');};
  function okBaslik(){
    var o=window.LEX_OKUL(),h=document.querySelector('.ust h1 small');if(!h)return;
    if(o){h.className='lex-okul';h.innerHTML=rozet(o,true,true)+'<span>'+esc(window.LEX_HUKUK_AD(o))+'</span>';h.setAttribute('role','button');h.setAttribute('aria-label','Okulunu değiştir: '+o.ad);}
    else{h.className='';h.textContent='Cebindeki çalışma asistanın';h.removeAttribute('role');h.removeAttribute('aria-label');}
  }
  var NOT_OKUL='Seçtiğin okul başlıkta görünür ve uygulamayı geliştirmek için yalnızca anonim olarak sayılır. Sonra değiştirebilirsin.';
  function trSirala(a,b){return a.localeCompare(b,'tr');}
  function sehirler(){var h={};OKULLAR.forEach(function(x){h[x.sehir]=(h[x.sehir]||0)+1;});return Object.keys(h).sort(trSirala).map(function(k){return {ad:k,n:h[k]};});}
  function okulBtn(x,i,mev){return '<button type="button" class="lex-ok-s'+(mev&&mev.ad===x.ad?' on':'')+'" data-i="'+i+'" role="option">'+rozet(x)+'<span>'+esc(x.ad)+'<small>'+esc(x.sehir)+(x.tur&&x.tur!=='Devlet'?' · '+esc(x.tur):'')+'</small></span></button>';}
  function ekBtn(tip,metin,alt){return '<button type="button" class="lex-ok-s lex-ok-ek" data-ek="'+tip+'" role="option"><span>'+esc(metin)+(alt?'<small>'+esc(alt)+'</small>':'')+'</span></button>';}
  function kisaAd(ad){var k=ad.replace(/\s+(Üniversitesi|Universitesi|University)\b.*$/i,'').split(/\s+/).filter(Boolean).map(function(w){return w.charAt(0).toLocaleUpperCase('tr');}).join('').slice(0,4);return (k||'?')+'Ü';}
  function rozSatCiz(){var o=window.LEX_OKUL(),s=$('lex-roz-sat');if(!s)return;s.style.display=(o&&okMod!=='yaz')?'':'none';if(!o)return;
    var v=rozResim(o);$('lex-roz-on').innerHTML=rozet(o,false,true);$('lex-roz-sec').textContent=v?'Değiştir':'Resim seç';$('lex-roz-kal').style.display=v?'':'none';}
  function rozKucult(f){return new Promise(function(ok,hata){
    if(!f||!/^image\//.test(f.type)||f.size>15*1048576)return hata();
    function ciz(k,w,h){try{var c=document.createElement('canvas');c.width=c.height=160;var x=c.getContext('2d'),t=Math.min(w,h);x.drawImage(k,(w-t)/2,(h-t)/2,t,t,0,0,160,160);
      var d=c.toDataURL('image/webp',.85);if(d.indexOf('data:image/webp')!==0)d=c.toDataURL('image/jpeg',.85);ok(d);}catch(e){hata();}}
    var u=URL.createObjectURL(f),im=new Image();im.onload=function(){URL.revokeObjectURL(u);ciz(im,im.naturalWidth,im.naturalHeight);};im.onerror=function(){URL.revokeObjectURL(u);hata();};im.src=u;});}
  $('lex-roz-sec').addEventListener('click',function(){$('lex-roz-dosya').click();});
  $('lex-roz-dosya').addEventListener('change',function(){var inp=this,f=inp.files&&inp.files[0],o=window.LEX_OKUL();if(!f||!o){inp.value='';return;}
    rozKucult(f).then(function(d){try{localStorage.setItem('lex-okul-resim',JSON.stringify({ad:o.ad,v:d}));}catch(e){window.MF_TOAST('Resim kaydedilemedi.');return;}okBaslik();rozSatCiz();},function(){window.MF_TOAST('Bu resim açılamadı.');}).then(function(){inp.value='';});});
  $('lex-roz-kal').addEventListener('click',function(){try{localStorage.removeItem('lex-okul-resim');}catch(e){}okBaslik();rozSatCiz();});
  function okCiz(){
    var ara=$('lex-ok-ara'),q=norm(ara.value.trim()),mev=window.LEX_OKUL(),o='',n=0;
    ara.hidden=false;rozSatCiz();
    if(okMod==='yaz'){
      $('lex-ok-b').textContent='Okulunun adını yaz';$('lex-ok-not').textContent='Okulunu listeye eklememize yardım eder. Yalnızca okul adı anonim olarak sayılır.';
      ara.placeholder='Örn. … Üniversitesi Hukuk Fakültesi';ara.setAttribute('aria-label','Okul adı');
      o='<button type="button" class="lex-ok-kaydet" id="lex-ok-kaydet"'+(ara.value.trim().length<3?' disabled':'')+'>Kaydet</button>'+ekBtn('geri','‹ Listeye dön');
      $('lex-ok-say').textContent='';
    }else if(okMod==='okul'){
      $('lex-ok-b').textContent=okSehir;$('lex-ok-not').textContent=NOT_OKUL;
      ara.placeholder=okSehir+' içinde ara';ara.setAttribute('aria-label','Okul ara');
      o+=ekBtn('sehirler','‹ Şehirler');
      OKULLAR.forEach(function(x,i){if(x.sehir!==okSehir)return;if(q&&norm(x.ad+' '+x.kisa).indexOf(q)<0)return;n++;o+=okulBtn(x,i,mev);});
      o+=ekBtn('yaz','Okulum listede yok','Adını yazabilirsin');
      $('lex-ok-say').textContent=n+' fakülte';
    }else{
      $('lex-ok-b').textContent='Hangi şehirde okuyorsun?';$('lex-ok-not').textContent=NOT_OKUL;
      ara.placeholder='Şehir ya da okul ara';ara.setAttribute('aria-label','Şehir ya da okul ara');
      var sh=sehirler();
      sh.forEach(function(x){if(q&&norm(x.ad).indexOf(q)<0)return;n++;o+='<button type="button" class="lex-ok-s" data-sh="'+esc(x.ad)+'" role="option"><span>'+esc(x.ad)+'<small>'+x.n+' fakülte</small></span><b class="lex-ok-ok" aria-hidden="true">›</b></button>';});
      if(q){OKULLAR.forEach(function(x,i){if(norm(x.ad+' '+x.kisa).indexOf(q)<0)return;n++;o+=okulBtn(x,i,mev);});}
      o+=ekBtn('yaz','Şehrim ya da okulum listede yok','Okulunun adını yazabilirsin');
      $('lex-ok-say').textContent=q?n+' sonuç':sh.length+' şehir · '+OKULLAR.length+' fakülte';
    }
    $('lex-ok-liste').innerHTML=o;
    [].forEach.call(document.querySelectorAll('#lex-ok-liste .lex-ok-s'),function(b){b.addEventListener('click',function(){
      if(b.dataset.i!=null){var x=OKULLAR[+b.dataset.i];okBitti({ad:x.ad,kisa:x.kisa});return;}
      if(b.dataset.sh){okSehir=b.dataset.sh;okMod='okul';ara.value='';okCiz();$('lex-ok-liste').scrollTop=0;return;}
      var ek=b.dataset.ek;
      if(ek==='sehirler'){okMod='sehir';okSehir='';ara.value='';okCiz();}
      else if(ek==='yaz'){okMod='yaz';ara.value='';okCiz();try{ara.focus();}catch(e){}}
      else if(ek==='geri'){okMod=okSehir?'okul':'sehir';ara.value='';okCiz();}
    });});
    var kb=$('lex-ok-kaydet');if(kb)kb.addEventListener('click',function(){var ad=ara.value.trim().replace(/\s+/g,' ').slice(0,80);if(ad.length<3)return;okBitti({ad:ad,kisa:kisaAd(ad),elle:true});});
    $('lex-ok-atla').textContent=okIlk?'Şimdilik atla':(mev?'Okul seçimini kaldır':'Vazgeç');
  }
  function okKartYenile(){var k=$('lex-okkart');if(k&&window.LEX_OKUL())k.hidden=true;}
  function okAc(ilkMi){OKSOZ.then(function(){okIlk=!!ilkMi;okMod='sehir';okSehir='';$('lex-ok-ara').value='';okCiz();ac(op);});}
  function okBitti(o,shDegisti){
    var eski=window.LEX_OKUL();yaz('lex-okul',o||{});okBaslik();kapat(op);if(window.LEX_OKKART_HAK)setTimeout(okKartYenile,0);
    if(((o&&o.ad)!==(eski&&eski.ad)||shDegisti)&&window.LEX_SAYAC_YENI)window.LEX_SAYAC_YENI();
    if(okIlk)setTimeout(function(){window.LEX_SINIF_SOR('okul');},320);
  }
  $('lex-ok-ara').addEventListener('input',function(){if(okMod==='yaz'){var kb=$('lex-ok-kaydet');if(kb)kb.disabled=this.value.trim().length<3;}else okCiz();});
  $('lex-ok-ara').addEventListener('keydown',function(e){if(e.key==='Enter'&&okMod==='yaz'){var kb=$('lex-ok-kaydet');if(kb&&!kb.disabled)kb.click();}});
  $('lex-ok-atla').addEventListener('click',function(){
    if(okIlk||(!window.LEX_OKUL()&&okSehir)){var sh=okSehir,eskiSh=oku('lex-sehir','');if(sh)yaz('lex-sehir',sh);okBitti(null,!!sh&&sh!==eskiSh);return;}
    if(window.LEX_OKUL())okBitti(null);else kapat(op);
  });
  op.addEventListener('click',function(e){if(e.target===op&&!okIlk)kapat(op);});
  document.querySelector('.ust h1').addEventListener('click',function(e){if(e.target.closest('.lex-okul'))okAc(false);});
  okBaslik();
  /* aşağı kaydırma + geri tuşu (05-olcu.js): arka plana dokunmayla kapanma kapalıyken (ilk açılış) kaydırarak kapanmaz; geri tuşu orada 'Şimdilik atla' yerine geçer */
  LEX_SHEET(op,{kapat:function(){if(okIlk)$('lex-ok-atla').click();else kapat(op);},izin:function(){return !okIlk;}});
  /* okul kartı: ilk açılışta pencere yok; 2. açılıştan ya da ilk günlük testten sonra ana ekranda nazik bir kart */
  var acN=(+oku('lex-acilis-n',0)||0)+1;yaz('lex-acilis-n',acN);
  function okKart(){
    var k=$('lex-okkart');if(!k)return;
    var goster=!window.LEX_OKUL()&&(+oku('lex-okkart-red',0)||0)<3&&Date.now()>(+oku('lex-okkart-sonra',0)||0)&&(acN>=2||oku('lex-okkart-hak',false));
    k.hidden=!goster;
  }
  window.LEX_OKKART_HAK=function(){yaz('lex-okkart-hak',true);okKart();};
  if($('lex-okkart')){
    $('lex-okkart-sec').addEventListener('click',function(){okAc(false);});
    $('lex-okkart-kapat').addEventListener('click',function(){yaz('lex-okkart-red',(+oku('lex-okkart-red',0)||0)+1);yaz('lex-okkart-sonra',Date.now()+3*864e5);okKart();});
  }
  okKart();
  (function(){var e=$('lex-cihaz-k');if(e)e.remove();})();

  // ---------- sınıf + dersler: TEK ortak pencere ----------
  /* Modlar: 'duzenle' = Derslerim (tek sayfa: sınıf + dersler, kaydedince sayfa yenilenir);
     'sor' = adımlı akış: 1) sınıf  2) sorumlu olunan dersler → devam(). Her ikisi de 'lex-sinif', 'lex-dersler' ve Ufuk'un 'lex-ufuk-sinif' anahtarını birlikte yazar. */
  var dp=$('lex-dr-p'),sec=[],ozel=[],mod='duzenle',adim=1,secSinif=null,eskiSinif=null,devam=null,sebep='',zorla=false,acik=false,ogrYok=false;
  var NOTLAR={sablon:'Hazır programı derslerine göre kuruyoruz. Sınıfını seç, derslerin hazır gelsin.',program:'Programını derslerine göre kurabilmemiz için sınıfını seç.',ufuk:'Sorular sınıfına göre gelir. Seçimin yalnızca bu cihazda kalır, istediğin zaman değiştirirsin.',okul:'Derslerin ve soruların sınıfına göre hazır gelir. İstediğin zaman değiştirirsin.'};
  function tumu(){var t=[];['1','2','3','4','H'].forEach(function(s){LEX_SINIF[s].forEach(function(x){if(t.indexOf(x)<0)t.push(x);});});return t;}
  function sinifAd(s){return LEX_SINIF_AD[s]||'';}
  function drCiz(){
    var sor=mod==='sor',a1=!sor||adim===1,a2=!sor||adim===2;
    $('lex-dr-e1').hidden=sor;$('lex-dr-sinif').hidden=!a1;$('lex-dr-adim2').hidden=!a2;
    $('lex-dr-ogr').hidden=!(sor&&adim===1);$('lex-dr-not').hidden=!sor;
    $('lex-dr-kaydet').hidden=sor&&adim===1;
    if(sor){
      $('lex-dr-b').textContent=adim===1?(sebep==='okul'&&!zorla?'Hoş geldin! Kaçıncı sınıftasın?':'Kaçıncı sınıftasın?'):'Hangi derslerden sorumlusun?';
      $('lex-dr-not').textContent=adim===1?(NOTLAR[sebep]||NOTLAR.okul):(secSinif?sinifAd(secSinif)+' listesinden geldi. ':'')+'Kapatıp açabilir, listede olmayan dersi aşağıdan ekleyebilirsin.';
      $('lex-dr-vazgec').textContent=adim===1?(zorla?'Vazgeç':'Şimdilik atla'):'‹ Sınıf';
      $('lex-dr-kaydet').textContent='Devam';
    }else{$('lex-dr-b').textContent='Derslerim';$('lex-dr-vazgec').textContent='Vazgeç';$('lex-dr-kaydet').textContent='Kaydet';}
    if(a1)cipler('lex-dr-sinif',['1','2','3','4','H'].map(function(s){return [s,LEX_SINIF_AD[s]];}),secSinif,function(s){
      if(s===secSinif&&sor){adim=2;drCiz();return;}
      secSinif=s;
      if(sor&&s===eskiSinif&&zorla)sec=lexDersler().slice();else sec=LEX_SINIF[s].concat(ozel.filter(function(x){return sec.indexOf(x)>=0;}));
      if(sor){adim=2;$('lex-dr-p').querySelector('.sheet-k').scrollTop=0;}
      drCiz();});
    if(a2)cipler('lex-dr-liste',tumu().concat(ozel).map(function(x){return [x,x];}),sec,function(x){var i=sec.indexOf(x);if(i>=0)sec.splice(i,1);else sec.push(x);drCiz();},true);
    $('lex-dr-say').textContent=a2?sec.length+' ders seçili':'';$('lex-dr-kaydet').disabled=!sec.length;
  }
  function geriEkle(){if(window.LEX_GERI&&LEX_GERI.ekle)LEX_GERI.ekle('lex-dr',geridenGel);}
  function kapatDr(geriden){
    if(!acik)return;acik=false;kapat(dp);
    if(!geriden&&window.LEX_GERI&&LEX_GERI.dus)LEX_GERI.dus('lex-dr');
  }
  /* sistem geri tuşu: 2. adımdaysa 1. adıma döner, değilse pencereyi kapatır (sor: atla sayılır) */
  function geridenGel(){
    if(!acik)return;
    if(mod==='sor'&&adim===2){adim=1;drCiz();geriEkle();return;}
    bitirDr(false,true);
  }
  /* sor akışı: kaydetmeden çık (atla / vazgeç) */
  function bitirDr(kaydedildi,geriden){
    var d=devam,m=mod,z=zorla;
    kapatDr(geriden);
    if(m==='sor'&&!kaydedildi&&!z)window.LEX_SINIF_ATLA_YAZ();
    if(m==='sor'&&d&&(kaydedildi||!z))setTimeout(function(){var f=d;d=null;f();},300);
  }
  function drAc(m,sb,dv,zr){
    mod=m;sebep=sb||'';devam=dv||null;zorla=!!zr;adim=1;acik=true;
    var t=tumu();sec=lexDersler().slice();ozel=sec.filter(function(x){return t.indexOf(x)<0;});
    var bel=window.LEX_SINIF_BELLI?window.LEX_SINIF_BELLI():'';
    var kayit=oku('lex-sinif',null);kayit=/^[1-4H]$/.test(String(kayit))?String(kayit):null;
    eskiSinif=kayit;
    if(m==='sor'){
      if(!zr||!kayit){sec=[];ozel=(oku('lex-dersler',[])||[]).filter(function(x){return typeof x==='string'&&t.indexOf(x)<0;}).slice(0,15);}
      secSinif=zr?kayit:null;
    }else secSinif=kayit;
    $('lex-dr-yeni').value='';$('lex-dr-hata').textContent='';$('lex-dr-vazgec').hidden=false;
    drCiz();ac(dp);geriEkle();
  }
  window.LEX_SINIF_SOR=function(sb,dv,opt){
    dv=typeof dv==='function'?dv:null;var z=!!(opt&&opt.zorla);
    if(!z&&(window.LEX_SINIF_BELLI()||window.LEX_SINIF_ATLANDI())){if(dv)dv();return;}
    if(acik){devam=dv||devam;return;}
    drAc('sor',sb,dv,z);
  };
  $('lex-dr-ogr').addEventListener('click',function(){
    yaz('lex-ufuk-sinif','0');
    bitirDr(true);
  });
  $('lex-dr-ekle').addEventListener('click',function(){
    var v=$('lex-dr-yeni').value.replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,30),h='';
    if(!v)return;
    if(v==='Diğer'||tumu().concat(ozel).some(function(x){return x.toLocaleLowerCase('tr')===v.toLocaleLowerCase('tr');}))h='Bu ders zaten listede.';
    else if(ozel.length>=15)h='En fazla 15 özel ders ekleyebilirsin.';
    $('lex-dr-hata').textContent=h;if(h)return;
    ozel.push(v);sec.push(v);$('lex-dr-yeni').value='';drCiz();
  });
  /* kendi geri kaydı var (geridenGel); kaydırma ve Escape arka plana dokunmayla aynı kurala uyar */
  LEX_SHEET(dp,{geri:false,kapat:function(){if(mod==='duzenle')kapatDr();else bitirDr(false);},izin:function(){return mod==='duzenle'||mod==='sor';}});   /* sor: aşağı kaydırma 'Şimdilik atla' (zorla: Vazgeç) */
  $('lex-dr-vazgec').addEventListener('click',function(){
    if(mod==='sor'){if(adim===2){adim=1;drCiz();return;}bitirDr(false);return;}
    kapatDr();
  });
  dp.addEventListener('click',function(e){if(e.target===dp&&mod==='duzenle')kapatDr();else if(e.target===dp&&mod==='sor')bitirDr(false);});
  $('lex-dr-kaydet').addEventListener('click',function(){
    if(!sec.length)return;
    var sira=tumu().concat(ozel).filter(function(x){return sec.indexOf(x)>=0;});
    yaz('lex-dersler',sira);
    if(secSinif){yaz('lex-sinif',secSinif);yaz('lex-ufuk-sinif',secSinif);}
    if(mod==='duzenle'){location.reload();return;}
    try{localStorage.removeItem('lex-sinif-atla');}catch(e){}
    /* sayfa yenilemeden dersleri canlı güncelle (sayaç ders listesi, şablonlar, Ufuk) */
    if(window.lexDersSelectYenile)lexDersSelectYenile();
    if(window.LEX_DERS_YENILE)window.LEX_DERS_YENILE();
    try{window.dispatchEvent(new Event('lex-sinif-degisti'));}catch(e){}
    var d=devam;devam=null;
    kapatDr();if(d)setTimeout(d,300);
  });
  var db=$('lex-ders-btn');if(db)db.addEventListener('click',function(){drAc('duzenle');});
  /* Ufuk'a ilk girişte (perde açıldıktan sonra) sınıf sorulur; bilinen ya da bugün atlanmışsa sorulmaz */
  function ufukSor(){var _t=performance.now();try{return ufukSor0.apply(this,arguments);}finally{if(window.LEX_OLC_IS)LEX_OLC_IS('ufuk sorusu',_t);}}
  function ufukSor0(){
    var b=document.body;if(!b||!b.classList.contains('s-mantik'))return;
    if(window.LEX_SINIF_BELLI()||window.LEX_SINIF_ATLANDI()||acik)return;
    var f=function(){
      if(!document.body.classList.contains('s-mantik')||acik||window.LEX_SINIF_BELLI()||window.LEX_SINIF_ATLANDI())return;
      window.LEX_SINIF_SOR('ufuk',function(){try{window.dispatchEvent(new Event('lex-sinif-degisti'));}catch(e){}});
    };
    if(window.LEX_PERDE&&window.LEX_PERDE.sonra)window.LEX_PERDE.sonra(f);else f();
  }
  if(window.MutationObserver)new MutationObserver(function(){setTimeout(ufukSor,0);}).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('load',function(){setTimeout(ufukSor,120);});

  // ---------- sınav takvimi ----------
  var SN_K='lex-sinavlar',TURLER=['Vize','Final','Bütünleme','HMGS','Diğer'];
  var AYK=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'],GK=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  var sp=$('lex-sn-p'),sDuz=null,sTur='Vize';
  function liste(){var l=oku(SN_K,[]);return Array.isArray(l)?l:[];}
  function gunFark(iso){var p=iso.split('-'),h=new Date(+p[0],+p[1]-1,+p[2]),b=new Date();b.setHours(0,0,0,0);return Math.round((h-b)/864e5);}
  function tarihYaz(iso){var p=iso.split('-'),t=new Date(+p[0],+p[1]-1,+p[2]);return t.getDate()+' '+AYK[t.getMonth()]+' '+GK[t.getDay()]+(t.getFullYear()!==new Date().getFullYear()?' '+t.getFullYear():'');}
  function kalanYaz(f){return f===0?'Bugün':f===1?'Yarın':f+' gün';}
  function notYaz(n){return String(Math.round(n*10)/10).replace('.',',');}
  function bugunISO(){var t=new Date();return t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2);}
  function ad(x){return x.tur==='HMGS'?'HMGS':x.ders+' · '+x.tur;}
  function snCiz(){
    var l=liste(),gel=[],gec=[];
    l.forEach(function(x){(gunFark(x.tarih)>=0?gel:gec).push(x);});
    gel.sort(function(a,b){return a.tarih<b.tarih?-1:1;});gec.sort(function(a,b){return a.tarih<b.tarih?1:-1;});
    var o='';
    gel.forEach(function(x){var f=gunFark(x.tarih);o+='<button type="button" class="lex-sr" data-id="'+x.id+'"><span>'+esc(ad(x))+'<small>'+tarihYaz(x.tarih)+'</small></span><b>'+kalanYaz(f)+'</b></button>';});
    gec.slice(0,12).forEach(function(x){var n=x.not;o+='<button type="button" class="lex-sr eski" data-id="'+x.id+'"><span>'+esc(ad(x))+'<small>'+tarihYaz(x.tarih)+'</small></span>'+(n===null||n===undefined?'<b class="gecti">Notu gir ›</b>':'<b class="notlu">'+notYaz(n)+'</b>')+'</button>';});
    $('lex-sn-liste').innerHTML=o||'<p class="lex-bos">Henüz sınav eklemedin. Vize, final ya da HMGS tarihini ekle; kalan günü burada ve Çalışma ekranında gör.</p>';
    $('lex-sn-ozet').textContent=gel.length?gel.length+' sınav yaklaşıyor · en yakını '+kalanYaz(gunFark(gel[0].tarih)).toLocaleLowerCase('tr'):'Vize, final ve HMGS tarihlerini ekle.';
    [].forEach.call(document.querySelectorAll('#lex-sn-liste .lex-sr'),function(b){b.addEventListener('click',function(){snAc(b.dataset.id);});});
    // sayaç ekranındaki şerit
    var y=$('lex-yakin');if(y){if(gel.length){var x=gel[0];y.hidden=false;var yh='<span><i class="lex-kum" aria-hidden="true"><svg class="lx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4 4 5.5 4 8.5s-4 4.5-4 8.5M16 3.5c0 4-4 5.5-4 8.5s4 4.5 4 8.5"/></svg></i> '+esc(ad(x))+' · '+tarihYaz(x.tarih)+'</span><b>'+kalanYaz(gunFark(x.tarih))+'</b>';if(y._h!==yh){y._h=yh;y.innerHTML=yh;}}else{y.hidden=true;y._h='';}}
    ortCiz(l);
  }
  function ortCiz(l){
    var w=+oku('lex-agirlik',40);if([30,40,50].indexOf(w)<0)w=40;$('lex-agr').value=String(w);
    var D={},sira=[];
    l.slice().sort(function(a,b){return a.tarih<b.tarih?-1:1;}).forEach(function(x){
      if(x.not===null||x.not===undefined||['Vize','Final','Bütünleme'].indexOf(x.tur)<0)return;
      if(!D[x.ders]){D[x.ders]={};sira.push(x.ders);}D[x.ders][x.tur]=x.not;});
    var o='';
    sira.forEach(function(d){var v=D[d].Vize,f=D[d]['Bütünleme']!==undefined?D[d]['Bütünleme']:D[d].Final,but=D[d]['Bütünleme']!==undefined;
      var alt=[];if(v!==undefined)alt.push('Vize '+notYaz(v));if(f!==undefined)alt.push((but?'Bütünleme ':'Final ')+notYaz(f));
      var ort=(v!==undefined&&f!==undefined)?notYaz(v*w/100+f*(100-w)/100):'–';
      o+='<div class="lex-or"><span>'+esc(d)+'<small>'+alt.join(' · ')+'</small></span><b>'+ort+'</b></div>';});
    $('lex-ort-liste').innerHTML=o;$('lex-ort-k').hidden=!sira.length;
  }
  $('lex-agr').addEventListener('change',function(){yaz('lex-agirlik',+this.value);ortCiz(liste());});
  function turCiz(){cipler('lex-sn-tur',TURLER.map(function(t){return [t,t];}),sTur,function(t){sTur=t;turCiz();});$('lex-sn-ders').disabled=sTur==='HMGS';}
  function snAc(id){
    var l=liste(),x=null;l.forEach(function(k){if(String(k.id)===String(id))x=k;});sDuz=x?x.id:null;
    var s=$('lex-sn-ders');s.innerHTML='';var dl=lexDersler().concat(['Diğer']);if(x&&x.ders&&dl.indexOf(x.ders)<0)dl.unshift(x.ders);
    dl.forEach(function(d){var o=document.createElement('option');o.value=d;o.textContent=d;s.appendChild(o);});
    sTur=x?x.tur:'Vize';if(x&&x.ders)s.value=x.ders;
    $('lex-sn-tarih').value=x?x.tarih:'';$('lex-sn-not').value=(x&&x.not!==null&&x.not!==undefined)?x.not:'';
    $('lex-sn-b').textContent=x?'Sınavı düzenle':'Sınav ekle';$('lex-sn-sil').hidden=!x;$('lex-sn-hata').textContent='';
    turCiz();ac(sp);
  }
  $('lex-sn-ekle').addEventListener('click',function(){snAc(null);});
  $('lex-sn-kaydet').addEventListener('click',function(){
    var t=$('lex-sn-tarih').value,nv=$('lex-sn-not').value.replace(',','.'),n=nv===''?null:+nv;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(t)){$('lex-sn-hata').textContent='Sınav tarihini seç.';return;}
    if(n!==null&&(isNaN(n)||n<0||n>100)){$('lex-sn-hata').textContent='Not 0 ile 100 arasında olmalı.';return;}
    var l=liste(),k={id:sDuz||Date.now(),ders:sTur==='HMGS'?'':$('lex-sn-ders').value,tur:sTur,tarih:t,not:n};
    l=l.filter(function(x){return x.id!==k.id;});l.push(k);yaz(SN_K,l.slice(-200));kapat(sp);snCiz();if(window.LEX_BILDIRIM_YENILE)window.LEX_BILDIRIM_YENILE();
  });
  $('lex-sn-sil').addEventListener('click',function(){if(sDuz===null)return;yaz(SN_K,liste().filter(function(x){return x.id!==sDuz;}));kapat(sp);snCiz();if(window.LEX_BILDIRIM_YENILE)window.LEX_BILDIRIM_YENILE();});
  var yk=$('lex-yakin');if(yk)yk.addEventListener('click',function(){if(window.MF_SAYFA)window.MF_SAYFA('program');window.scrollTo(0,document.body.scrollHeight);});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)snCiz();});
  snCiz();
})();
