// ---- Anonim kullanım sayacı: Google Apps Script adresi buraya yazılınca çalışır (boşken hiçbir veri gönderilmez) ----
var SAYAC_URL='https://script.google.com/macros/s/AKfycbxVbGhs7Gjpt_nkIjYZmiuLL0dSnSFc07JKoeM6n_zVfUb652R3K3U7Dh3_kRXYjEznCQ/exec';
// ---- Hazır ders listeleri (fakülteye göre değişebilir; kullanıcı "Dersleri düzenle" ile değiştirir) ----
var LEX_SINIF={
  '1':['Anayasa Hukuku','Medeni Hukuk','Hukuk Başlangıcı','Roma Hukuku','Hukuk Tarihi','İktisat'],
  '2':['Borçlar Genel','Ceza Genel','İdare Hukuku','Milletlerarası Hukuk','Genel Kamu Hukuku','Hukuk Felsefesi','Kamu Maliyesi'],
  '3':['Borçlar Özel','Ceza Özel','Eşya Hukuku','Medeni Usul','Ticaret Hukuku','İdari Yargı','Vergi Hukuku'],
  '4':['Ceza Muhakemesi','İcra ve İflas','İş Hukuku','Miras Hukuku','Kıymetli Evrak','Deniz Ticareti','Sigorta Hukuku','MÖHUK','Avukatlık Hukuku'],
  'H':['Anayasa Hukuku','İdare Hukuku','İdari Yargı','Genel Kamu Hukuku','Medeni Hukuk','Borçlar Hukuku','Ticaret Hukuku','Medeni Usul','İcra ve İflas','İş Hukuku','MÖHUK','Ceza Hukuku','Ceza Muhakemesi','Vergi Hukuku','Avukatlık Hukuku','Milletlerarası Hukuk','Hukuk Felsefesi','Hukuk Tarihi']
};
var LEX_SINIF_AD={'1':'1. sınıf','2':'2. sınıf','3':'3. sınıf','4':'4. sınıf','H':'HMGS'};
/* Sınıf/ders seçiminin tek kaynağı: 'lex-sinif' ('1'..'4','H'), 'lex-dersler' (dizi), 'lex-ufuk-sinif' (Hukukçunun Ufku; '1'..'4','H' ya da '0' = öğrenci değilim).
   Seçilmemişse HİÇBİR YERE varsayılan (HMGS dahil) yazılmaz; yalnızca ekranda gösterilecek liste için aşağıdaki yedek kullanılır. */
function lexDersler(){
  var l=null;try{l=JSON.parse(localStorage.getItem('lex-dersler')||'null');}catch(e){}
  if(!l||!l.length)l=LEX_SINIF.H;   /* yalnızca görüntü yedeği (sayaç ders listesi); depoya yazılmaz */
  return l.filter(function(x){return typeof x==='string'&&x&&x!=='Diğer';}).slice(0,40);
}
function lexDersSelectYenile(){
  var l=lexDersler().concat(['Diğer']);
  ['pm-ders','dnm-o-ders'].forEach(function(id){var s=document.getElementById(id);if(!s)return;var eski=s.value;s.innerHTML='';
    l.forEach(function(x){var o=document.createElement('option');o.value=x;o.textContent=x;s.appendChild(o);});
    if(eski&&l.indexOf(eski)>=0)s.value=eski;});
}
(function(){
  function oku(k){try{var x=localStorage.getItem(k);return x===null?null:JSON.parse(x);}catch(e){return null;}}
  function yaz(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function gec(s){s=(s===null||s===undefined)?'':String(s);return /^[1-4H]$/.test(s)?s:'';}
  function hEsit(l){var h=LEX_SINIF.H;return Array.isArray(l)&&l.length===h.length&&h.every(function(x){return l.indexOf(x)>=0;});}
  function bugun(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
  /* Sınıf seçildi mi? '1'..'4' | 'H' | '0' (öğrenci değilim) | 'x' (sınıf bilinmiyor ama dersler elle seçilmiş: saygı gösterilir) | '' (seçilmedi).
     Göç: Ufuk'ta seçilmiş ama lex-sinif yoksa lex-sinif (ve dersler) tamamlanır. Eski otomatik HMGS atlaması (lex-sinif yok + dersler tam HMGS listesi) "seçilmedi" sayılır. */
  function belli(){
    var s=gec(oku('lex-sinif')),u=gec(oku('lex-ufuk-sinif')),d=oku('lex-dersler');
    if(s){if(!u&&oku('lex-ufuk-sinif')!=='0')yaz('lex-ufuk-sinif',s);if(!Array.isArray(d)||!d.length)yaz('lex-dersler',LEX_SINIF[s].slice());return s;}
    if(u){yaz('lex-sinif',u);if(!Array.isArray(d)||!d.length||hEsit(d))yaz('lex-dersler',LEX_SINIF[u].slice());return u;}
    if(oku('lex-ufuk-sinif')==='0')return '0';
    if(Array.isArray(d)&&d.length&&!hEsit(d))return 'x';
    return '';
  }
  window.LEX_SINIF_BELLI=belli;
  window.LEX_SINIF_ATLANDI=function(){return oku('lex-sinif-atla')===bugun();};
  window.LEX_SINIF_ATLA_YAZ=function(){yaz('lex-sinif-atla',bugun());};
  belli();   /* göçü ders listeleri çizilmeden önce yap */
  lexDersSelectYenile();
})();
