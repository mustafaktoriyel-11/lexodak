// Metinli PDF'i uygulamadaki gibi pdf.js ile okuyup özet motorundan geçirir; REF verilirse ölçer.
// node pdfkosu.mjs a.pdf [b.pdf ...]  (REF=referans.txt KES=1 => '# --- KİTAP KESİTİ' sonrasını sayma)
import fs from 'fs'; import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const pdfjs=await import('/home/claude/tjs/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
globalThis.OZ_AYAR=process.env.AYAR?JSON.parse(process.env.AYAR):null;
const OZ=require('/home/claude/lexodak/ozet.js');const olc=require('/home/claude/ozet-test/olc.js');
const src=fs.readFileSync('/home/claude/lexodak/js/12-kutuphane.js','utf8');
const a=src.indexOf('  function sbPuan(t)'),b=src.indexOf('  /* OCR satırları');
const ortam={};new Function('ortam',src.slice(a,b)+';ortam.sbKalite=sbKalite;ortam.sbPuan=sbPuan;ortam.duz=sbYukseklikDuzelt;ortam.hece=sbHeceBirlestir;')(ortam);
const sayfalar=[];const kal=[];
for(const f of process.argv.slice(2)){
  const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(f)),isEvalSupported:false,useSystemFonts:true}).promise;
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();const s=ortam.duz(OZ.pdfjsSatirlar(tc.items));
    const vp=pg.getViewport({scale:1});s.w=vp.width;s.h=vp.height;let say=0;s.forEach(l=>say+=ortam.sbPuan(l.t));const k=say>=40?ortam.sbKalite(s):0;kal.push(+k.toFixed(2));sayfalar.push(say>=40?s:[]);}
}
console.log('sayfa',sayfalar.length,'kalite<0.88:',kal.filter(k=>k<.88).length,'min',Math.min(...kal));
if(!process.env.HECESIZ)console.log('hece',ortam.hece(sayfalar));
const r=OZ.sablon(sayfalar,{oran:.2,ad:'kitap.pdf'});
fs.writeFileSync('/home/claude/ozet-test/pdfkosu.json',JSON.stringify({mod:r.mod,basliklar:r.basliklar.map(x=>'  '.repeat(x.seviye||0)+'s'+x.sayfa+' ['+(x.kind||x.tur||'')+'] '+x.t),ozet:r.ozet.map(o=>'s'+o.sayfa+' ['+(o.baslik||'').slice(0,40)+'] '+o.t),tanimlar:r.tanimlar.map(o=>o.t),sartlar:(r.sartlar||[]).map(o=>o.t)},null,1));
console.log('mod',r.mod,'baslik',r.basliklar.length,'ozet',r.ozet.length,'tanim',r.tanimlar.length,'sart',(r.sartlar||[]).length,'atif',r.atiflar.length);
if(process.env.REF){let ref=fs.readFileSync(process.env.REF,'utf8').split('\n');if(process.env.KES){const i=ref.findIndex(x=>x.startsWith('# --- KİTAP KESİTİ'));if(i>=0)ref=ref.slice(0,i);}
  ref=ref.filter(x=>x.trim()&&!x.startsWith('#'));
  for(const o of [.1,.2,.3]){const rr=OZ.sablon(sayfalar,{oran:o,ad:'kitap.pdf'});const m=olc(ref,rr.ozet.map(x=>x.t+' '+(x.maddeler||[]).join(' ')));delete m.eksik;console.log('oran',o,JSON.stringify(m));}}
