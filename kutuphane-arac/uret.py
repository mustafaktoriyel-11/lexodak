# Kullanım: python3 kutuphane-arac/uret.py   (Chrome: /usr/bin/google-chrome, Playwright + Pillow)
# Kütüphane rafı ve kitap kapaklarının ESKİ CSS ile çizilmiş (gradyan/gölge yığını) görünüşünü hazır webp'ye çevirir → img/kutuphane/
# Kaynak: kutuphane-arac/eski-boyama.css (uygulama.css'ten alınan eski Kütüphane bölümü, dondurulmuş; görünümü değiştirmek için burayı düzenleyip yeniden üret)
# Çıktılar:
#   kapak.webp        kapak yüzü (deri grenisi hariç: CSS'te --gr karosu kalır; çerçeve, yaldız bantlar, cilt) — alfa katmanı; renk CSS'te tek gradyan olarak altına gelir
#   sayfa-gunduz/gece.webp  sayfa kesiti + kapak gölgesi (kapağın dışına taşan; kitap kutusundan her yöne 12 px büyük)
#   golge.webp        yalnız kapak gölgesi (boş kitaplarda sayfa kesiti yok)
#   raf-zemin-gunduz/gece.webp  raf arka panosu: vinyet + dikey ton (grenli doku CSS'te kalır)
#   raf-ust-gunduz/gece.webp    rafın üst iç gölgesi/ışık çizgisi (yatay uzatılır)
#   tahta-gunduz/gece.webp      hücre altındaki raf tahtası (yaldız çizgili) + kitap altı gölgesi
import os,io,sys
from playwright.sync_api import sync_playwright
from PIL import Image
KOK=os.path.dirname(os.path.abspath(__file__));CIK=os.path.join(KOK,'..','img','kutuphane')
os.makedirs(CIK,exist_ok=True)
CSS=open(os.path.join(KOK,'eski-boyama.css'),encoding='utf-8').read()
S=3;W=110;H=165;M=12;HW=125  # ölçek, kitap genişlik/yükseklik (CSS px, oran 2:3), gölge payı, hücre genişliği
def sayfa(gece,ek):
    return '''<!doctype html><html class="%s"><head><meta charset=utf-8><style>html,body{margin:0;background:transparent!important}
%s
.kt-raf{display:block!important;width:600px;margin:0!important;padding:0!important;overflow:visible!important;background:none!important;box-shadow:none!important;border-radius:0!important}
#dt-liste{display:none}#kt-kitaplar{display:block!important}
.kt-hucre{display:block!important;position:absolute;left:40px;top:40px;width:%dpx;height:%dpx;padding:0!important;margin:0!important}
.kt-hucre::before,.kt-hucre::after{display:none!important}
.kt-bk{position:absolute!important;left:0;top:0;width:%dpx!important;max-width:none!important;height:%dpx!important;aspect-ratio:auto!important;margin:0}
.kt-bk .kb-ic,.kt-bk .kb-sf,.kt-bk::after{display:none!important}
.kt-bk .kb-kap{border-radius:0!important}
%s</style></head><body><div class="kt-raf"><div id="kt-kitaplar"><div class="kt-hucre"><button class="kt-bk" style="--c1:#7C2D3B;--c2:#4C1621"><span class="kb-sf"></span><span class="kb-kap"><i class="kb-cilt"></i><span class="kb-ic"></span></span></button></div></div></div></body></html>'''%('mf-gece' if gece else '',CSS,HW,H,W,H,ek)
def kaydet(png,ad,kes=None,kalite=None,lossless=False):
    im=Image.open(io.BytesIO(png)).convert('RGBA')
    if kes:im=im.crop(kes)
    yol=os.path.join(CIK,ad)
    if lossless:im.save(yol,'WEBP',lossless=True,quality=100,method=6)
    else:im.save(yol,'WEBP',quality=kalite or 90,alpha_quality=kalite or 90,method=6)
    print(ad,im.size,os.path.getsize(yol))
def main():
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        def ac(gece,ek,ol=S):
            c=b.new_context(viewport={'width':700,'height':600},device_scale_factor=ol);p=c.new_page();p.set_content(sayfa(gece,ek));p.wait_for_timeout(300);return c,p
        def klip(p,sel,m=0):
            r=p.evaluate("(s)=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}",sel)
            return dict(x=r[0]-m,y=r[1]-m,width=r[2]+2*m,height=r[3]+2*m)
        png={}
        for gece in (0,1):
            g='gece' if gece else 'gunduz'
            # kapak yüzü: renk gradyanı şeffaf, gölge yok, sayfa kesiti yok
            c,p=ac(gece,'.kt-raf{--gr:none}.kt-bk{--k1:transparent;--k2:transparent}.kt-bk::before{display:none!important}.kb-kap{box-shadow:none!important}')
            png['kapak'+g]=p.screenshot(clip=klip(p,'.kb-kap'),omit_background=True);c.close()
            # sayfa kesiti + gölge (kapak yüzü şeffaf: gölge yalnız dışarıda görünür)
            c,p=ac(gece,'.kb-kap{background:none!important}.kb-kap::before,.kb-kap::after,.kb-cilt{display:none!important}')
            png['sayfa'+g]=p.screenshot(clip=klip(p,'.kt-bk',M),omit_background=True);c.close()
            if not gece:
                c,p=ac(gece,'.kt-bk::before{display:none!important}.kb-kap{background:none!important}.kb-kap::before,.kb-kap::after,.kb-cilt{display:none!important}')
                png['golge']=p.screenshot(clip=klip(p,'.kt-bk',M),omit_background=True);c.close()
            # raf zemini (vinyet + dikey ton), dokusuz; üst iç gölge ayrı
            c,p=ac(gece,'.kt-hucre{display:none!important}.kt-raf{--gr:none;width:100px!important;height:200px;box-shadow:none!important}.kt-raf{background:radial-gradient(125% 85% at 50% 38%,transparent 42%,rgba(0,0,0,.5)),linear-gradient(180deg,color-mix(in srgb,var(--rb) 82%,#fff) 0,var(--rb) 16%,var(--rl) 72%,var(--rd))!important}',1)
            png['zemin'+g]=p.screenshot(clip=dict(x=0,y=0,width=100,height=200));c.close()
            c,p=ac(gece,'.kt-hucre{display:none!important}.kt-raf{width:100px!important;height:60px;background:none!important}.kt-raf{box-shadow:%s!important}'%('inset 0 1px 0 rgba(255,255,255,.08),inset 0 10px 14px -8px rgba(0,0,0,.8)' if gece else 'inset 0 1px 0 rgba(255,255,255,.08),inset 0 10px 14px -8px rgba(0,0,0,.6)'))
            png['ust'+g]=p.screenshot(clip=dict(x=0,y=0,width=100,height=60),omit_background=True);c.close()
            # raf tahtası: .kt-hucre::after kutusu
            c,p=ac(gece,'.kt-bk{display:none!important}.kt-hucre::after{display:block!important}.kt-raf{--rl:%s;--rd:%s}'%(('#43291A','#22140B') if gece else ('#6E4326','#3B2314')))
            r=p.evaluate("()=>{const r=document.querySelector('.kt-hucre').getBoundingClientRect();return [r.x,r.bottom]}")
            png['tahta'+g]=p.screenshot(clip=dict(x=r[0],y=r[1]-9,width=HW,height=26),omit_background=True);c.close()
        b.close()
    a,bb=png['kapakgunduz'],png['kapakgece']
    print('kapak gündüz==gece piksel:',Image.open(io.BytesIO(a)).convert('RGBA').tobytes()==Image.open(io.BytesIO(bb)).convert('RGBA').tobytes())
    kaydet(a,'kapak.webp',kalite=92)
    for g in ('gunduz','gece'):
        kaydet(png['sayfa'+g],'sayfa-%s.webp'%g,kalite=92)
        kaydet(png['zemin'+g],'raf-zemin-%s.webp'%g,lossless=True)
        # üst gölge: orta 16 px genişlik (yan kenar etkisi yok), ilk 28 px yükseklik
        kaydet(png['ust'+g],'raf-ust-%s.webp'%g,kes=(S*40,0,S*56,S*28),lossless=True)
        kaydet(png['tahta'+g],'tahta-%s.webp'%g,kalite=95)
    kaydet(png['golge'],'golge.webp',kalite=92)
    t=sum(os.path.getsize(os.path.join(CIK,f)) for f in os.listdir(CIK));print('toplam',t)
main()
