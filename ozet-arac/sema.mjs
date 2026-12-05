import fs from 'fs'; import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const pdfjs=await import('/home/claude/tjs/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
globalThis.SEMA_DBG=!!process.env.SEMA;
const OZ=require('/home/claude/lexodak/ozet.js');
const src=fs.readFileSync('/home/claude/lexodak/js/12-kutuphane.js','utf8');
const a=src.indexOf('  function sbPuan(t)'),b=src.indexOf('  /* OCR satırları');
const o={};new Function('ortam',src.slice(a,b)+';ortam.sbPuan=sbPuan;ortam.duz=sbYukseklikDuzelt;ortam.hece=sbHeceBirlestir;')(o);
const S=[];for(const f of process.argv.slice(2)){const d=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(f)),isEvalSupported:false}).promise;
for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);const s=o.duz(OZ.pdfjsSatirlar((await p.getTextContent()).items));let n=0;s.forEach(l=>n+=o.sbPuan(l.t));S.push(n>=40?s:[]);}}
o.hece(S);const r=OZ.sablon(S,{oran:.2});
for(const t of r.semalar||[]){console.log('\n## '+t.baslik+' (s.'+t.sayfa+')');console.log('| '+t.sutunlar.join(' | ')+' |');for(const x of t.satirlar)console.log('| '+x.map(c=>c.slice(0,70)).join(' | ')+' |');}
console.log('\nsema',(r.semalar||[]).length);
