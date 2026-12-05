// Şema ölçümü: referans tablolarının satırlarından kaçı motorun bir tablosunda satır olarak var (kök örtüşmesi >= .5)
import fs from 'fs'; import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const pdfjs=await import('/home/claude/tjs/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const OZ=require('/home/claude/lexodak/ozet.js');
const src=fs.readFileSync('/home/claude/lexodak/js/12-kutuphane.js','utf8');
const a=src.indexOf('  function sbPuan(t)'),b=src.indexOf('  /* OCR satırları');
const o={};new Function('ortam',src.slice(a,b)+';ortam.sbPuan=sbPuan;ortam.duz=sbYukseklikDuzelt;ortam.hece=sbHeceBirlestir;')(o);
const REF=JSON.parse(fs.readFileSync('/home/claude/ozet-test/sema-referans.json'));
const KIT={cmk:['cmk/kitap.pdf'],sahtecilik:['sahtecilik/kitap.pdf'],iptal:['iptal/kitap.pdf'],idari:['idari/kitap.pdf'],sebepsiz:['sebepsiz/kitap1.pdf','sebepsiz/kitap2.pdf']};
const kat=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[̀-ͯ]/g,'');
const kok=s=>kat(s).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w.length>2&&!['ile','veya','olan','için'].includes(w)).map(w=>w.slice(0,5));
const ort=(x,y)=>{const A=[...new Set(kok(x))],B=new Set(kok(y));if(!A.length)return 0;return A.filter(w=>B.has(w)).length/A.length;};
let topR=0,topB=0,topT=0,topU=0;
for(const [ad,dosyalar] of Object.entries(KIT)){
  const S=[];for(const f of dosyalar){const d=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync('/home/claude/ozet-test/'+f)),isEvalSupported:false}).promise;
  for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);const s=o.duz(OZ.pdfjsSatirlar((await p.getTextContent()).items));let n=0;s.forEach(l=>n+=o.sbPuan(l.t));S.push(n>=40?s:[]);}}
  o.hece(S);const r=OZ.sablon(S,{oran:.2});const M=r.semalar||[];
  const satirlar=M.flatMap(t=>t.satirlar.map(x=>x[0]));
  let rb=0,rt=0;
  for(const t of REF[ad]||[]){let n=0;for(const row of t.satirlar){if(satirlar.some(m=>Math.max(ort(row,m),ort(m,row))>=.5))n++;}rb+=n;rt+=t.satirlar.length;
    if(process.env.AYRINTI)console.log('  ',ad,'|',t.baslik,n+'/'+t.satirlar.length);}
  console.log(ad.padEnd(11),'motor tablo',M.length,'satır',satirlar.length,'| referans satır yakalama',rb+'/'+rt);
  topR+=rb;topT+=rt;topU+=satirlar.length;topB+=satirlar.filter(m=>(REF[ad]||[]).some(t=>t.satirlar.some(row=>Math.max(ort(row,m),ort(m,row))>=.5))).length;
}
console.log('TOPLAM yakalama',topR+'/'+topT,'('+(100*topR/topT).toFixed(0)+'%)','isabet',topB+'/'+topU);
