(function(){
  var $=function(i){return document.getElementById(i);};
  var saat=$('pm-saat'),bb=$('pm-basla'),sy=$('pg-sayac');if(!saat||!bb||!sy)return;
  var az=matchMedia('(prefers-reduced-motion: reduce)');
  function sure(){return az.matches?0:620;}
  // yüksekliği ölçerek yumuşak katla / aç
  // iki aşamalı: katla1 yazar ve (animasyonlu ise) 2. aşamayı döndürür; katla tek öğe için ikisini arka arkaya çalıştırır
  function katla1(e,k,aninda,hm){
    if(!e)return;var tok=(e._oeTok||0)+1;e._oeTok=tok;
    var bitir=function(){if(e._oeTok!==tok)return;if(k){e.style.height='0px';}else{e.classList.remove('oe-kt');e.style.height='';e.style.overflow='';e.style.boxSizing='';}mo.takeRecords();};   /* kendi yazımımız önbelleği düşürmesin */
    if(k){
      if(e._oeK)return;e._oeK=1;e.inert=true;e.setAttribute('aria-hidden','true');
      e.classList.remove('seans-gizli');
      var h=aninda?0:(hm!=null?hm:e.getBoundingClientRect().height);if(!aninda)e._oeHs=h;   /* anında kapanışta yükseklik kullanılmaz: ölçüp yerleşim zorlama */
      e.style.boxSizing='border-box';e.style.overflow='hidden';
      if(aninda||!sure()||!h){e.classList.add('oe-kt','oe-kapan');e.style.height='0px';return;}
      e.classList.remove('oe-kt');e.style.height=h+'px';
      return function(){e.classList.add('oe-kt','oe-kapan');e.style.height='0px';setTimeout(bitir,sure()+60);};
    }else{
      if(!e._oeK)return;e._oeK=0;e.inert=false;e.removeAttribute('aria-hidden');e.classList.remove('seans-gizli');
      e.classList.remove('oe-kt','oe-kapan');e.style.height='auto';
      var h2=aninda?0:(e._oeH2!=null?e._oeH2:e.getBoundingClientRect().height);e._oeH2=null;if(!aninda)e._oeHs=h2;
      if(aninda||!sure()||!h2){e.style.height='';e.style.overflow='';e.style.boxSizing='';return;}
      e.classList.add('oe-kapan');e.style.height='0px';
      return function(){e.classList.add('oe-kt');e.classList.remove('oe-kapan');e.style.height=h2+'px';setTimeout(bitir,sure()+60);};
    }
  }
  function katla(e,k,aninda){var f=katla1(e,k,aninda);if(f){void e.offsetHeight;f();}}
  /* Açık yükseklik önbelleği: kök öğelerin (hedefler + maskot) açık yüksekliği boştayken bir kez ölçülür (prime), basışta yeniden ölçülmez.
     cg: geçerlilik sayacı; boyut/yazı tipi/tema olayı ve kök içindeki her içerik değişimi artırır (mo) */
  var cg=1,pT=0,tSon=0,mo=new MutationObserver(function(r){if(r.some(ilg)){cg++;planla(700);}});
  function ilg(m){var t=m.target;t=t.nodeType===1?t:t.parentNode;return !(t&&t.closest&&t.closest('.tb-sayfa'));}   /* üst bantta sayfa başlığı değişimi yüksekliği etkilemez (dar ekranda gizli, tablette tek satır) */
  function gec(e){return !!e&&e._oeR&&e._oeG===cg&&e._oeC!=null;}
  function sakla(e,h){if(e&&e._oeR){e._oeC=h;e._oeG=cg;}}
  // çok öğe: önce hepsini ölç (tek yerleşim; önbellek geçerliyse hiç ölçmez), sonra yaz, tek stil akışı zorlayıp animasyonu başlat
  // mE/mK: aynı toplu işte ters yönde katlanan tek ek öğe (maskot)
  function toplu(l,k,aninda,mE,mK){
    var L=mE?l.concat([mE]):l,n=l.length,h=[],f=[],o=[],i,e,ki;
    if(!aninda&&sure()){
      for(i=0;i<L.length;i++){e=L[i];ki=i<n?k:mK;if(e&&ki&&!e._oeK){if(e.classList.contains('seans-gizli'))e.classList.remove('seans-gizli');if(gec(e))h[i]=e._oeC;else o.push(i);}}
      for(i=0;i<o.length;i++){e=L[o[i]];h[o[i]]=e.getBoundingClientRect().height;sakla(e,h[o[i]]);}
      var ac=[];   /* açılacaklar: önce hepsi 'auto' yapılır, sonra hepsi okunur (öğe başına yaz-oku yerleşimi yok) */
      for(i=0;i<L.length;i++){e=L[i];if(e&&!(i<n?k:mK)&&e._oeK&&e._oeH2==null){e.classList.remove('seans-gizli','oe-kt','oe-kapan');e.style.height='auto';ac.push(e);}}
      for(i=0;i<ac.length;i++)ac[i]._oeH2=ac[i].getBoundingClientRect().height;
    }
    for(i=0;i<L.length;i++)f[i]=katla1(L[i],i<n?k:mK,aninda,h[i]);
    var v=false;for(i=0;i<f.length;i++)if(f[i])v=true;
    if(v){void getComputedStyle(document.body).opacity;for(i=0;i<f.length;i++)if(f[i])f[i]();}   /* yalnız stil akışı yeter (başlangıç değeri işlensin); yerleşim hesabı gerekmez */
  }
  window.LV_KATLA=katla;window.LV_TOPLU=function(l,k,a){toplu(l,k,a);};
  /* Kaydırma önizlemesi: çalışırken sayfadan başka sekmeye geçişte üst bant geri gelir; önizleme sayfasının sonunda duracağı yeri (dy) önceden bulur */
  var fkK='',fkV=0,ozK='',ozV=0;
  function anK(){return cg+'|'+innerWidth+'x'+innerHeight+'|'+document.body.className;}   /* ölçü anahtarı: önbellek sayacı + pencere + gövde sınıfları */
  var olT=0;function olBirak(){cancelAnimationFrame(olT);olT=requestAnimationFrame(function(){olT=requestAnimationFrame(function(){olT=0;document.body.classList.remove('oe-olc');});});}   /* geçişsiz sınıfı stil hesaplandıktan SONRAKİ karede kaldır: eşzamanlı yerleşim zorlamaz */
  window.LV_FARK=function(){
    var B=document.body,m=$('pm'),hd=document.querySelector('header.ust');
    if(!m||!B.classList.contains('lv-odak'))return 0;
    if(mo.takeRecords().some(ilg))cg++;var ak=anK();if(fkK===ak)return fkV;   /* aynı düzen: yeniden ölçme (2 tam stil + yerleşim) */
    var t0=m.getBoundingClientRect().top,hc=hd&&hd.className,hs=hd&&hd.style.cssText;
    B.classList.add('oe-olc');B.classList.remove('lv-odak');
    if(hd&&hd._oeK){hd.classList.remove('oe-kt','oe-kapan');hd.style.height='auto';}
    var t1=m.getBoundingClientRect().top;
    if(hd){hd.className=hc;hd.style.cssText=hs;}
    B.classList.add('lv-odak');void B.offsetWidth;B.classList.remove('oe-olc');
    mo.takeRecords();fkK=ak;fkV=t1-t0;return fkV;
  };
  function hedefler(){
    var l=[document.querySelector('header.ust'),document.querySelector('#pg-sayac .pm-mod'),$('pm-domates')];
    var ilk=sy.querySelector('section.kart');
    [].forEach.call(sy.children,function(c){if(c!==ilk)l.push(c);});
    l.push($('pm-sik-k'));
    l=l.filter(Boolean);
    l.forEach(function(e){if(!e._oeR){e._oeR=1;mo.observe(e,{childList:true,characterData:true,attributes:true,subtree:true});}});
    return l;
  }
  var mk=document.createElement('div');mk.className='oe-maskot';mk.id='oe-maskot';mk.setAttribute('aria-hidden','true');mk._oeR=1;
  var dg=document.querySelector('#pg-sayac .pm-dugmeler');if(dg&&dg.parentNode)dg.parentNode.insertBefore(mk,dg.nextSibling);
  var mkS=null;
  function maskot(){var as=!!($('pm-siki')&&$('pm-siki').checked);if(mkS===as&&mk.firstChild)return;mkS=(as&&!window.LX_SUTUN)?null:as;   /* LX_SUTUN index.html sonunda tanımlanır; hazır değilken sütunsuz aslan önbelleğe alınmasın */
    mk.innerHTML='<div class="om-i">'+(as?(window.LX_SUTUN||''):'')+'<svg viewBox="0 0 120 120"><use href="#'+(as?'mf-aslan':'mf-kedi')+'"/></svg></div>';}
  var olK=0;
  function sifirla(){olK=0;cg++;planla(700);}
  addEventListener('resize',sifirla);addEventListener('orientationchange',sifirla);try{visualViewport.addEventListener('resize',sifirla);}catch(_){}try{document.fonts.addEventListener('loadingdone',sifirla);}catch(_){}try{new MutationObserver(sifirla).observe(document.documentElement,{attributes:true,attributeFilter:['class']});}catch(_){}
  function olc(){
    if(olK)return;   /* pencere boyutu değişmediyse ölçü aynı: yerleşim okumadan (innerHeight bile yerleşim zorlar) çık; resize/viewport olayı sıfırlar */
    var vh=innerHeight;try{if(window.visualViewport&&visualViewport.height)vh=Math.min(vh,Math.round(visualViewport.height));}catch(_){}
    var B=saat.offsetWidth||230,nav=$('alt-nav');gen=innerWidth>=760;if(saat.offsetWidth)olK=1;
    var navH=(!gen&&nav)?nav.offsetHeight:0;
    var avW=gen?(sy.clientWidth-60):(innerWidth-20);
    /* yatay tablette düğmeler ve sayfa boşlukları 150 px'e sığmıyordu (Duraklat/Bitir ekrandan taşıyordu): pay büyütüldü */
    var H=vh-navH,EK=OE_EK+(gen&&innerWidth>innerHeight?95:0),Wt=Math.min(avW,680),M;
    if(H-EK-64-10>=Wt){M=Math.round(Math.min(112,H-EK-10-Wt));}else{M=0;}
    maskotsuz=!M;document.body.style.setProperty('--omS',(M||64)+'px');
    var W=Math.max(B,Math.min(Wt,H-EK-(M?M+10:0))),S=W/B;
    var bos=H-(W+EK+(M?M+10:0));document.body.style.setProperty('--oeUst',Math.max(8,Math.round(bos/2))+'px');
    saat.style.setProperty('--lvS',S.toFixed(4));saat.style.setProperty('--lvI',(1/S).toFixed(4));saat.style.setProperty('--lvM',((W-B)/2).toFixed(1)+'px');
  }
  var acik=null,maskotsuz=false,OE_EK=150,gen=false;
  /* Kaydırma önizlemesi, Çalışma'ya DÖNERKEN: sayaç çalışıyorsa sayfa son (odak) düzeniyle önizlensin; yoksa geçişte kadran/bant sıçrıyordu.
     Yalnız #pg-sayac'ın kendi içi hazırlanır (başka sekme görünürken genel gövde sınıfına dokunulmaz); dönen değer önizlemenin dikey farkıdır */
  var onzK=false;
  window.LV_ONZ=function(){
    if(innerWidth>=760||acik||!/Duraklat/.test(bb.textContent)||sayacSayfasi())return 0;
    var B=document.body,m=$('pm'),hd=document.querySelector('header.ust'),hl=hedefler(),i;
    onzK=true;if(mo.takeRecords().some(ilg))cg++;var ak=anK(),bil=ozK===ak;sy.classList.add('lv-onz');olc();
    B.classList.add('oe-olc');
    for(i=0;i<hl.length;i++)if(hl[i]!==hd)katla(hl[i],true,true);
    maskot();katla(mk,maskotsuz,true);
    if(bil){mo.takeRecords();olBirak();return ozV;}   /* aynı düzen: ölçmeden önceki sonucu kullan; stil akışı çağıranın okumasıyla tek seferde */
    var t0=m.getBoundingClientRect().top,hc=hd&&hd.className,hs=hd&&hd.style.cssText;
    B.classList.add('lv-odak');if(hd){hd.classList.add('oe-kt','oe-kapan');hd.style.height='0px';hd.style.overflow='hidden';}
    var t1=m.getBoundingClientRect().top;
    B.classList.remove('lv-odak');if(hd){hd.className=hc;hd.style.cssText=hs;}
    void B.offsetWidth;B.classList.remove('oe-olc');
    mo.takeRecords();ozK=ak;ozV=t1-t0;return ozV;
  };
  window.LV_ONZ_BIRAK=function(){   /* sürükleme vazgeçildi: önizleme için yapılan hazırlığı geri al */
    if(!onzK)return;onzK=false;sy.classList.remove('lv-onz');
    if(acik)return;var B=document.body,hl=hedefler(),hd=document.querySelector('header.ust');
    B.classList.add('oe-olc');
    hl.forEach(function(e){if(e!==hd)katla(e,false,true);});katla(mk,true,true);
    void B.offsetWidth;B.classList.remove('oe-olc');
  };
  function planla(ms){clearTimeout(pT);pT=setTimeout(function(){(window.requestIdleCallback||setTimeout)(prime);},ms);}
  /* boşta, dinlenme yerleşiminde açık yükseklikleri bir kez ölç: basışta ölçüm/yerleşim zorlaması olmasın */
  function prime(){
    pT=0;if(acik===true&&!onzK&&!document.hidden&&sayacSayfasi()&&sy.offsetWidth){   /* çalışırken: kaydırma farkını boşta bir kez ölç, ilk kaydırmada ölçülmesin */
      if(Date.now()-tSon<1200){planla(600);return;}
      if(mo.takeRecords().some(ilg))cg++;if(fkK!==anK())LV_FARK();return;}
    if(acik!==false||onzK||document.hidden||!sayacSayfasi())return;
    if(Date.now()-tSon<1200){planla(600);return;}   /* geçiş animasyonu sürerken dokunma */
    if(!sy.offsetWidth)return;
    var hl=hedefler(),i,yaz=[];
    for(i=0;i<hl.length;i++){if(hl[i]._oeK||/oe-kt/.test(hl[i].className)){planla(600);return;}if(!gec(hl[i]))yaz.push(hl[i]);}
    olc();
    if(!yaz.length&&(maskotsuz||gec(mk)))return;
    yaz.forEach(function(e){sakla(e,e.getBoundingClientRect().height);});
    if(!maskotsuz&&!gec(mk)){maskot();var sc=mk.className,sh=mk.style.height;mk.classList.remove('oe-kt','oe-kapan');mk.style.height='auto';var h=mk.getBoundingClientRect().height;mk.style.setProperty('transition','none','important');mk.className=sc;mk.style.height=sh;void mk.offsetHeight;mk.style.removeProperty('transition');sakla(mk,h);   /* geri yüklerken geçiş yok: yoksa 0→6 px açılıp kapanıyor, alttaki kart zıplıyordu */}
    mo.takeRecords();
  }
  function sayacSayfasi(){return !/(^|\s)s-(program|istat|mantik|mevzuat|kutuphane)(\s|$)/.test(document.body.className);}
  function guncelle(){var _t=performance.now();try{return guncelle0.apply(this,arguments);}finally{if(window.LEX_OLC_IS)LEX_OLC_IS('sayaç katlama',_t);}}
  function guncelle0(aninda){
    if(onzK&&sayacSayfasi()){onzK=false;sy.classList.remove('lv-onz');}   /* önizleme gerçek geçişe devroldu */
    var on=/Duraklat/.test(bb.textContent)&&sayacSayfasi();
    if(on===acik)return;var ilk=acik===null;acik=on;tSon=Date.now();
    if(on)olc();
    var hl=hedefler(),B=document.body,fl=on&&!aninda&&!ilk&&sure()&&gen,r0=null;   /* FLIP yalnız tablet düzeninde (≥760 px) gerekir: dar ekranda kadran yeri değişmez */
    if(mo.takeRecords().some(ilg))cg++;   /* bu görevde başkasının yaptığı içerik değişimi önbelleği düşürsün; aşağıdaki kendi yazımlarımız sayılmaz */
    if(fl)r0=saat.getBoundingClientRect();
    /* Sekme değişimi (aninda): geçişsiz ve tek karede uygula; yoksa üst bant/boşluk 620 ms boyunca açılıp kapanarak diğer sekmeyi zıplatıyordu */
    var sess=!!aninda&&!ilk;if(sess)B.classList.add('oe-olc');
    /* Kapanırken: önce son (dinlenme) yerleşiminde, geçişsiz ve TÜM hedefler açıkken ölç (FLIP).
       Sırayla/geçiş sürerken ölçmek 0fr sütununda şişmiş yükseklik veriyordu -> kadran aşağı kaçıp yukarı sıçrıyordu. */
    if(!on&&!aninda&&!ilk&&sure()){
      var sv=hl.filter(function(e){return e._oeK;});
      if(sv.every(gec))sv.forEach(function(e){e._oeH2=e._oeC;});   /* önbellek geçerli: ölçü bloğu (tam stil + yerleşim ×3) atlanır */
      else{
      sv=sv.map(function(e){return[e,e.className,e.style.height];});
      B.classList.add('oe-olc');B.classList.remove('lv-odak');
      sv.forEach(function(a){a[0].classList.remove('oe-kt','oe-kapan');a[0].style.height='auto';});
      sv.forEach(function(a){a[0]._oeH2=a[0].getBoundingClientRect().height;sakla(a[0],a[0]._oeH2);});
      sv.forEach(function(a){a[0].className=a[1];a[0].style.height=a[2];});
      B.classList.add('lv-odak');void B.offsetWidth;B.classList.remove('oe-olc');void B.offsetWidth;
      }
    }
    if(!on)B.classList.remove('lv-odak');
    if(on)maskot();
    mk._oeH2=on&&gec(mk)?mk._oeC:null;mk._oeHs=null;   /* maskot açılırken yüksekliği önbellekten */
    toplu(hl,on,aninda||ilk,mk,!on||maskotsuz);
    if(on&&!maskotsuz&&mk._oeHs!=null&&!gec(mk))sakla(mk,mk._oeHs);   /* soğuk açılışta ölçülen değer sonraki basışlar için */
    if(on)B.classList.add('lv-odak');
    /* Açılış FLIP: tablette sınıf değişince dinlenme yerleşimi (flex/space-evenly) anında kalkar; fark kadar ters öteleyip 0'a oynat */
    if(fl){var r1=saat.getBoundingClientRect(),dx=r0.left+r0.width/2-(r1.left+r1.width/2),dy=r0.top+r0.height/2-(r1.top+r1.height/2);
      if((Math.abs(dx)>.5||Math.abs(dy)>.5)&&saat.animate){   /* Web Animations: stil yeniden hesaplatmadan, yalnız ötelemeyi oynatır (takılma olmasın) */
        try{if(saat._flA)saat._flA.cancel();var cs=getComputedStyle(document.documentElement);
          saat._flA=saat.animate([{translate:dx.toFixed(1)+'px '+dy.toFixed(1)+'px'},{translate:'0px 0px'}],{duration:sure(),easing:(cs.getPropertyValue('--oeE')||'ease').trim()||'ease'});}catch(_){}}}
    if(sess)olBirak();
    mo.takeRecords();planla(on?1500:900);
    if(on&&!ilk&&!aninda)window.scrollTo({top:0,behavior:az.matches?'auto':'smooth'});
  }
  new MutationObserver(function(){guncelle(false);}).observe(bb,{childList:true,characterData:true,subtree:true});
  new MutationObserver(function(){guncelle(true);planla(800);}).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',function(){if(acik)olc();});

  /* ---- Odak sırasında sol altta maskot + konuşma balonu (kadran animasyonuna dokunmaz; ~760 ms sonra açılır) ---- */
  var m2=document.createElement('div');m2.className='oe-mk2';m2.id='oe-mk2';m2.inert=true;
  m2.innerHTML='<div class="m2-i" aria-hidden="true"></div><div class="m2-b" role="status"></div>';
  document.body.appendChild(m2);
  var m2i=m2.firstChild,m2b=m2.lastChild,m2T=0,m2I=0,m2Son='',m2Ac=false;
  function oku(k,v){try{var x=JSON.parse(localStorage.getItem(k)||'null');return x==null?v:x;}catch(e){return v;}}
  function gunA(t){var x=new Date(t);return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate();}
  function sk(dk){dk=Math.round(dk);var N='\u00a0';if(dk<60)return dk+N+'dk';var h=Math.floor(dk/60),m=dk%60;return h+N+'sa'+(m?' '+m+N+'dk':'');}
  function m2Yaz(){
    var kay=oku('pm-kayit',{}),bu=(kay[gunA(Date.now())]||{}).dk||0,du=oku('pm-durum',null);
    if(du&&du.calisiyor&&du.mod==='odak'&&du.bitis){var g=(du.toplam-Math.max(0,du.bitis-Date.now()))/60000;if(g>0)bu+=g;}
    var pr=oku('mf-program',null),G=pr&&pr.g||[],var_=G.some(function(x){return x&&x.length;}),gi=(new Date().getDay()+6)%7,pl=G[gi]||[],hd=0;
    pl.forEach(function(x){hd+=+x.dk||0;});
    var h;
    if(hd>0){var y=Math.min(100,Math.round(bu/hd*100));
      h=bu>=hd?'<b>Bugünkü hedefini tamamladın!</b> '+sk(bu)+' çalıştın.':'Bugün <b>'+sk(bu)+'</b> · hedef '+sk(hd);
      h+='<span class="m2-bar"><i style="width:'+y+'%"></i></span>';}
    else if(var_)h='Bugün planında ders yok · <b>'+sk(bu)+'</b> çalıştın';
    else h='Bugün <b>'+sk(bu)+'</b> çalıştın. Bir program yapalım mı?<button type="button" class="m2-l">Hazır programlardan seç ›</button>';
    if(h!==m2Son){m2Son=h;m2b.innerHTML=h;}
  }
  function m2Yer(){
    var nav=$('alt-nav'),nr=nav&&getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect():null,ray=!!nr&&nr.height>nr.width,nb=nr&&!ray?innerHeight-nr.top:0,nl=ray?nr.right:0,sz=maskotsuz?64:Math.min(84,parseInt(document.body.style.getPropertyValue('--omS'))||84);
    m2.style.setProperty('--m2B',nb+'px');m2.style.setProperty('--m2L',nl+'px');m2.style.setProperty('--m2S',sz+'px');
    var top=innerHeight-nb-8-sz,L=nl+8,avail=innerWidth-L-8;
    [saat,document.querySelector('#pg-sayac .pm-dugmeler')].forEach(function(e){
      if(!e)return;var r=e.getBoundingClientRect();
      if(r.bottom>top&&r.top<innerHeight-nb&&r.right>L&&r.left>L)avail=Math.min(avail,r.left-L-8);
    });
    var w=Math.min(268,avail-sz-10);
    if(w<120){m2.style.setProperty('--m2W','0px');return false;}
    m2.style.setProperty('--m2W',w+'px');return true;
  }
  function m2Goster(){
    m2T=0;if(!acik)return;
    maskot();m2i.innerHTML=mk.innerHTML;m2Yaz();
    if(!m2Yer()){return;}
    m2.inert=false;m2.classList.add('acik');m2Ac=true;
    clearInterval(m2I);m2I=setInterval(m2Yaz,20000);
  }
  function m2Gizle(){
    clearTimeout(m2T);m2T=0;clearInterval(m2I);m2I=0;
    if(m2Ac){m2Ac=false;m2.classList.remove('acik');m2.inert=true;}
  }
  function m2Esle(){var _t=performance.now();try{return m2Esle0.apply(this,arguments);}finally{if(window.LEX_OLC_IS)LEX_OLC_IS('mini sayaç',_t);}}
  function m2Esle0(){
    if(acik){if(!m2Ac&&!m2T)m2T=setTimeout(m2Goster,az.matches?60:760);}
    else m2Gizle();
  }
  m2.addEventListener('click',function(e){
    if(e.target.closest('.m2-l')&&window.MF_SB_AC)window.MF_SB_AC();
  });
  new MutationObserver(m2Esle).observe(bb,{childList:true,characterData:true,subtree:true});
  new MutationObserver(m2Esle).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',function(){if(m2Ac&&!m2Yer())m2Gizle();else if(acik&&!m2Ac&&!m2T)m2Esle();});
  (function(){var e=window.MF_PR;if(e)window.MF_PR=function(){try{return e.apply(this,arguments);}finally{if(m2Ac)m2Yaz();}};})();
  guncelle(true);m2Esle();planla(1500);
  // yükleme ekranı (js/29-acilis.js): ölçüler ilk Başlat'tan önce, beklemeden alınsın
  window.LEX_ODAK_ON=function(){clearTimeout(pT);tSon=0;prime();};
})();
