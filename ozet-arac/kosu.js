// Özet motoru deneme koşusu: tesseract TSV (sayfa başına) -> sbOcrOgeler -> pdfjsSatirlar -> LEXOZET.sablon
// kullanım: node kosu.js <tsv-klasörü> <sayfaSayısı> <olcek> [oran]
const fs=require('fs');
globalThis.OZ_AYAR=process.env.AYAR?JSON.parse(process.env.AYAR):null;
const OZ=require('/home/claude/lexodak/ozet.js');
const src=fs.readFileSync('/home/claude/lexodak/js/12-kutuphane.js','utf8');
function kes(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i,j);}
eval(kes("  function sbPuan(t)","  /* fotoğraf/taranmış sayfa: sayfayı çiz").replace(/^  var /mg,'var '));
const [dir,N,olcek,oran]=[process.argv[2],+process.argv[3],+process.argv[4],+(process.argv[5]||.2)];
function tsvOku(f){
  const L={},rows=fs.readFileSync(f,'utf8').split('\n').slice(1).map(r=>r.split('\t')).filter(r=>r.length>=12);
  let H=0;
  for(const r of rows){const [lv,pg,bl,pa,li,wo,x,y,w,h,conf,...t]=r;if(lv==='1')H=+h;if(lv!=='5')continue;
    const k=bl+'.'+pa+'.'+li;(L[k]=L[k]||{words:[]}).words.push({text:t.join('\t'),confidence:+conf,bbox:{x0:+x,y0:+y,x1:+x+ +w,y1:+y+ +h}});}
  return {lines:Object.values(L),H};
}
const sayfalar=[];let ocr=0;
for(let p=1;p<=N;p++){const {lines,H}=tsvOku(`${dir}/tsv-${p}.tsv`);const s=sbOcrSatirlar(lines,olcek,H);let say=0;s.forEach(l=>say+=sbPuan(l.t));
  sayfalar.push(say>=40?s:[]);}
const t0=Date.now();
const r=OZ.sablon(sayfalar,{oran,ad:'kitap.pdf'});
const cikti={mod:r.mod,sure:Date.now()-t0,basliklar:(r.basliklar||[]).map(b=>`${'  '.repeat(b.seviye||0)}s${b.sayfa} ${b.t}`),ozet:r.ozet.map(o=>`s${o.sayfa} [${(o.baslik||'').slice(0,40)}] ${o.t}`),
  tanimlar:r.tanimlar.map(o=>`s${o.sayfa} ${o.t}`),sartlar:(r.sartlar||[]).map(o=>`s${o.sayfa} ${o.t}`),istisnalar:r.istisnalar.map(o=>`s${o.sayfa} ${o.t}`),
  atiflar:r.atiflar.map(o=>`${o.kanun} m.${o.madde} (${o.adet})`),kararlar:(r.kararlar||[]).map(o=>`s${o.sayfa} ${o.t.slice(0,140)}`),sinyal:r.istatistik&&r.istatistik.sinyal};
fs.writeFileSync(process.argv[6]||'/home/claude/ozet-test/kosu.json',JSON.stringify(cikti,null,1));
console.log('mod',r.mod,'ozet',r.ozet.length,'baslik',cikti.basliklar.length,'tanim',r.tanimlar.length,'sart',(r.sartlar||[]).length,'atif',r.atiflar.length,'karar',(r.kararlar||[]).length,'ms',cikti.sure);
if(process.env.BAS){for(const b of r.basliklar.filter(b=>b.t.length>100).slice(0,3))console.log(JSON.stringify(b).slice(0,300));}
if(process.env.REF){
  const olc=require('/home/claude/ozet-test/olc.js');
  const ref=fs.readFileSync(process.env.REF,'utf8').split('\n').filter(x=>x&&!x.startsWith('#'));
  for(const o of [.1,.2,.3]){const rr=OZ.sablon(sayfalar,{oran:o,ad:'kitap.pdf'});const m=olc(ref,rr.ozet.map(x=>x.t+' '+(x.maddeler||[]).join(' ')));delete m.eksik;console.log('oran',o,JSON.stringify(m));}
}
