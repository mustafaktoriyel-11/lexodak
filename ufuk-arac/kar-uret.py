# Kullanım: python3 ufuk-arac/kar-uret.py  (js/22-ufuk-sahne.js içindeki <g class="uf-kar"> karını yeniden üretir; tohum sabit, aynı çıktı)
# Ufuk kış sahnesi: sütun başlıkları, tabanlar, basamaklar, korkuluklar ve tapınakta düzensiz kar + yakın sütunlarda buz saçağı
import re,math,random
R=random.Random(20261207)
HASSAS=[1]
def f(v):
    return str(int(round(v))) if HASSAS[0]==0 else ('%.1f'%v).rstrip('0').rstrip('.')
def egri(P,kapali=True):
    # orta noktalardan geçen ikinci derece eğri (C yerine Q: daha kısa yol)
    n=len(P);m=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2)
    s0=m(P[-1],P[0]);o='M'+f(s0[0])+','+f(s0[1])
    for i in range(n):
        q=m(P[i],P[(i+1)%n]);o+='Q'+f(P[i][0])+','+f(P[i][1])+' '+f(q[0])+','+f(q[1])
    return o+'Z'
def gurultu(n=3):
    k=[(R.uniform(1.5,6.5),R.uniform(0,6.28),R.uniform(.25,1)) for _ in range(n)];t=sum(a for _,_,a in k)
    return lambda u:sum(a*math.sin(w*u*math.pi+p) for w,p,a in k)/t
def baslik(xa,xb,y,yon,ince=1.0,damla=True,buzlu=False,buz_y=None,buz_s=1.0):
    """xa..xb yüzeyin üst kenarı (y). yon: rüzgâr altı taraf (+1 sağ, -1 sol) kar orada daha kalın."""
    w=xb-xa;T=max(3.2,w*R.uniform(.15,.19))*ince
    oL=w*R.uniform(.015,.05);oR=w*R.uniform(.015,.05)
    tepe=.5+yon*R.uniform(.06,.16);g=gurultu(5);N=12
    ust=[]
    for i in range(N+1):
        u=i/N;x=xa-oL+(w+oL+oR)*u
        zarf=max(0,1-abs(u-tepe)/max(tepe,1-tepe))**.5
        h=T*(.06+.94*zarf)*(1+.42*g(u))
        ust.append((x,y-h))
    lipL=T*R.uniform(.3,.6);lipR=T*R.uniform(.3,.6)
    alt=[(xb+oR*.3,y+lipR*.5),(xb-w*.03,y+lipR*.9)]
    d=sorted(R.uniform(.15,.85) for _ in range(R.randint(1,2))) if damla else []
    xs=[]
    for u in reversed(d):
        x=xa+w*u;dw=w*R.uniform(.035,.06);dh=T*R.uniform(.35,.7)
        xs+=[(x+dw*1.6,y+T*.18),(x+dw*.7,y+dh*.65),(x,y+dh),(x-dw*.7,y+dh*.6),(x-dw*1.6,y+T*.18)]
    alt+=[(xb-w*.12,y+T*.22)]+xs+[(xa+w*.12,y+T*.22),(xa+w*.03,y+lipL*.9),(xa-oL*.3,y+lipL*.5)]
    P=ust+alt
    govde=egri(P)
    # gövdenin alt kısmında, kenarı izleyen yumuşak gölge (düz bant değil)
    ic=ust[2:-2];gol=[(x,yy+(y-yy)*(.66+.12*g(i/len(ic)))) for i,(x,yy) in enumerate(ic)]+list(reversed([(x,y+T*.2) for x,_ in ic]))
    o='<path class="kar" d="'+govde+'"/>'+('<path class="kar-g" d="'+egri(gol)+'"/>' if w>60 else '')
    if buzlu:
        o+=buzlar(xa+w*.03,xb-w*.03,buz_y,buz_s)
    return o
def buzlar(xa,xb,y,s):
    n=R.randint(3,4)+int(4*s);o=''
    # kümeler: buz saçağı tek tek değil öbek öbek
    merk=[R.uniform(.08,.92) for _ in range(R.randint(2,3))]
    for i in range(n):
        u=min(.97,max(.03,R.choice(merk)+R.gauss(0,.07)));x=xa+(xb-xa)*u
        L=(16+44*R.random()**1.5)*s;wd=(7+6*R.random())*s;b=R.uniform(-.12,.12)*wd
        o+='<path class="buz" d="M'+f(x-wd/2)+','+f(y-1)+' Q'+f(x-wd*.2+b)+','+f(y+L*.55)+' '+f(x+b*1.6)+','+f(y+L)+' Q'+f(x+wd*.22+b)+','+f(y+L*.5)+' '+f(x+wd/2)+','+f(y-1)+' Z"/>'
    return o
def serit(xa,xb,y,t0,uc=1.0,bosluk=True,lip=1.2):
    """basamak / sahanlık üstünde kar: kenarlarda yığılır, ortada incelir, yer yer açık kalır"""
    w=xb-xa;g=gurultu(5);N=18;bol=[]
    if bosluk:
        for _ in range(R.choice([0,1,1,2])):
            c=R.uniform(.25,.75);bol.append((c,R.uniform(.03,.09)))
    def kal(u):
        k=t0*(.55+.45*g(u))+t0*uc*1.6*(max(0,.18-u)/.18)**1.3+t0*uc*1.6*(max(0,u-.82)/.18)**1.3
        for c,r in bol:
            if abs(u-c)<r:k*=max(0,(abs(u-c)/r))**2.5
        return k
    parca=[];cur=[]
    for i in range(N+1):
        u=i/N;k=kal(u)
        if k<.35:
            if len(cur)>2:parca.append(cur)
            cur=[]
        else:cur.append((xa+w*u,k))
    if len(cur)>2:parca.append(cur)
    o=''
    for p in parca:
        ust=[(x,y-k) for x,k in p];altk=[(x,y+lip*(.6+.4*math.sin(x*.37))) for x,_ in reversed(p)]
        o+='<path class="kar" d="'+egri(ust+altk)+'"/>'
    return o
def egik(p0,p1,gen,t):
    """korkuluk üstü: eğik çizgi boyunca değişken kalınlıkta kar"""
    g=gurultu(4);N=14;sol=[];sag=[]
    dx,dy=p1[0]-p0[0],p1[1]-p0[1];L=math.hypot(dx,dy);nx,ny=-dy/L,dx/L
    if ny>0:nx,ny=-nx,-ny
    for i in range(N+1):
        u=i/N;x=p0[0]+dx*u;y=p0[1]+dy*u;k=t*(.7+.5*g(u))*(.6 if u>.9 else 1)
        sol.append((x+nx*k,y+ny*k));sag.append((x-nx*gen*.35,y-ny*gen*.35+1.2))
    return '<path class="kar" d="'+egri(sol+list(reversed(sag)))+'"/>'

s=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','js','22-ufuk-sahne.js')).read()
k=s[s.index("var KATMAN='")+12:];k=k[:k.index("';")]
sut=k[k.index('<g class="uf-sutunlar">'):k.index('<g class="uf-tapinak">')]
o='<defs><linearGradient id="uf-buz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="bz1"/><stop offset=".55" class="bz2"/><stop offset="1" class="bz3"/></linearGradient></defs>'
for i,g in enumerate(re.findall(r'<g>(.*?)</g>',sut)):
    a=[tuple(float(v) for v in m) for m in re.findall(r'<rect class="cl-a" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"',g)]
    _,ab,ta=a;sc=ab[2]/194;HASSAS[0]=0 if sc>.45 else 1;yon=1 if i<7 else -1   # rüzgâr altı: yolun ortasına bakan taraf
    o+=baslik(ab[0],ab[0]+ab[2],ab[1]+1.5,yon,buzlu=sc>.45,buz_y=ab[1]+ab[3]-.5,buz_s=sc)
    o+=baslik(ta[0],ta[0]+ta[2],ta[1]+1.2,-yon,ince=.8,damla=sc>.3)
HASSAS[0]=1
# basamaklar
for x,y,w in [tuple(float(v) for v in m) for m in re.findall(r'<rect class="m-t" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="[\d.]+"',k)]:
    o+=serit(x+1,x+w-1,y+2.4,R.uniform(2.6,3.6),uc=R.uniform(.8,1.4))
o+=serit(1083.5,1347.5,797.5,3.6,uc=1.3,lip=1.8)
o+=egik((1117.5,690.5),(1090.5,774.5),12,5.5)+egik((1313.5,690.5),(1340.5,774.5),12,5.5)
# tapınak çatısı: alınlık eğimleri ve saçak (küçük; yalnız düzensiz kalınlık)
def cati():
    o='';g=gurultu(4);N=16;ust=[];alt=[]
    for i in range(N+1):
        u=i/N;x=1138+154*u;y=612-29.5*(1-abs(u-.5)*2);t=(2.2+1.6*g(u))*(1-.5*abs(u-.5))
        ust.append((x,y-t));alt.append((x,y+1.2 if .05<u<.95 else y))
    o+='<path class="kar" d="'+egri(ust+list(reversed(alt)))+'"/>'
    return o+serit(1133,1297,612.4,1.5,uc=.6,bosluk=False,lip=1.4)
o+=cati()
yeni='<g class="uf-kar">'+o
eski_bas=k.index('<g class="uf-kar">');eski_son=k.index('<g class="uf-merdiven">',eski_bas)
k2=k[:eski_bas]+yeni+k[eski_son:]
s2=s.replace(k,k2)
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','js','22-ufuk-sahne.js'),'w').write(s2)
print('eski',eski_son-eski_bas,'yeni',len(yeni))
