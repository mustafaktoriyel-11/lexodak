# Lex Odak özet uçtan uca: PDF'i kütüphaneye ekle, Özet çıkar, sonucu JSON olarak al (Tesseract CDN istekleri yerelden)
import sys, json, asyncio, os, re
from playwright.async_api import async_playwright
PDF=sys.argv[1]; OUT=sys.argv[2]; URL=sys.argv[3] if len(sys.argv)>3 else 'http://localhost:8121/'
T='/home/claude/tjs/node_modules/'
def yerel(u):
    p=re.sub(r'^https://cdn\.jsdelivr\.net/npm/','',u).split('?')[0]
    if 'traineddata' in p: return '/home/claude/tjs/tur.traineddata.gz'
    m=re.match(r'tesseract\.js@v?[\d.]+/(.*)',p)
    if m: return T+'tesseract.js/'+m.group(1)
    m=re.match(r'tesseract\.js-core@v?[\d.]+/(.*)',p)
    if m: return T+'tesseract.js-core/'+m.group(1)
    return None
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--mute-audio'])
        c=await b.new_context(viewport={'width':412,'height':892},locale='tr-TR',is_mobile=True,has_touch=True)
        async def rt(route):
            f=yerel(route.request.url)
            if f and os.path.exists(f):
                ct='application/wasm' if f.endswith('.wasm') else 'application/javascript' if f.endswith('.js') else 'application/octet-stream'
                await route.fulfill(path=f,headers={'content-type':ct,'access-control-allow-origin':'*'})
            else:
                print('YOK',route.request.url); await route.abort()
        await c.route('https://cdn.jsdelivr.net/**',rt)
        pg=await c.new_page()
        pg.on('pageerror',lambda e:print('ERR',e))
        pg.on('console',lambda m: print('CON',m.text) if m.type in ('error','warning') else None)
        await pg.goto(URL); await pg.wait_for_timeout(4500)
        await pg.add_style_tag(content='#lex-okkart,#yukle{display:none!important}')
        await pg.click('nav >> text=Kütüphane'); await pg.wait_for_timeout(1500)
        await pg.set_input_files('#kt-dosya',PDF); await pg.wait_for_timeout(1500)
        await pg.click('#kt-sh-kaydet'); await pg.wait_for_timeout(2500)
        # dosyanın bulunduğu ders kitabını aç
        d=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#kt-kitaplar .kt-bk')].find(x=>!x.classList.contains('bos'));return b&&b.getAttribute('data-ders')})()")
        await pg.click(f'#kt-kitaplar .kt-bk[data-ders="{d}"]'); await pg.wait_for_timeout(2000)
        await pg.click('.kt-dd'); await pg.wait_for_timeout(800)
        await pg.click('#kt-mn-sablon')
        t0=asyncio.get_event_loop().time(); son=''
        while asyncio.get_event_loop().time()-t0<900:
            await pg.wait_for_timeout(3000)
            durum=await pg.evaluate("(()=>{const e=document.getElementById('sb-ilk');return e?e.textContent:'__bitti__'})()")
            if durum!=son: print('..',durum,flush=True); son=durum
            if durum=='__bitti__': break
        await pg.screenshot(path=OUT.replace('.json','.png'))
        veri=await pg.evaluate("""(async()=>{const r=indexedDB.open('lex-kutuphane');return await new Promise(ok=>{r.onsuccess=()=>{const db=r.result;const n=[...db.objectStoreNames];const tx=db.transaction(n.includes('meta')?'meta':n[0]);const st=tx.objectStore(n.includes('meta')?'meta':n[0]);const q=st.getAll();q.onsuccess=()=>ok(q.result.filter(x=>x.sablon).map(x=>x.sablon));};});})()""")
        json.dump(veri,open(OUT,'w'),ensure_ascii=False,indent=1)
        print('kaydedildi',OUT,len(veri))
        await b.close()
asyncio.run(main())
