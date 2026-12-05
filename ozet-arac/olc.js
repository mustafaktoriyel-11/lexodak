// Özet kalitesi: öğrenci özetindeki noktaların (referans) kaçı motor özetinde karşılanıyor (geri çağırma) ve
// motor cümlelerinin kaçı bir referans noktasına denk geliyor (isabet). Benzerlik: 5 harflik kök örtüşmesi.
const fs=require('fs');
const DUR0=('ve ile veya ya da de da bir bu şu o için gibi olan olarak ise ki ne hem çok daha en göre kadar sonra önce ancak fakat ama yahut hâlinde halinde olup olması olmak ise'.split(' '));
const DUR=new Set(DUR0.map(w=>w.replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')));
function lc(s){return s.replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase();}
function katla(s){return lc(s).replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function kok(s){return katla(s).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!DUR.has(w)).map(w=>/^\d/.test(w)?w:w.slice(0,5));}
function ort(a,b){const B=new Set(b);let n=0;const A=[...new Set(a)];for(const x of A)if(B.has(x))n++;return A.length?n/A.length:0;}
module.exports=function(referans,cumleler){
  const R=referans.map(kok),C=cumleler.map(kok);
  let kar=0;const eksik=[];
  R.forEach((r,i)=>{const m=Math.max(0,...C.map(c=>ort(r,c)));if(m>=.5)kar++;else eksik.push(referans[i]);});
  let isa=0;C.forEach(c=>{const m=Math.max(0,...R.map(r=>ort(c,r)));if(m>=.35)isa++;});
  return {geri:+(kar/R.length).toFixed(3),isabet:+(C.length?isa/C.length:0).toFixed(3),ozetCumle:C.length,referans:R.length,eksik};
};
