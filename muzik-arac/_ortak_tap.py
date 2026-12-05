# (ortak sampler, yol_orkestra.py'den) Hukukçunun Ufku · tapınak müziği — gerçek enstrüman örnekleriyle (VSCO-2 CE, CC0) yeniden düzenleme
# Ezgi ve akorlar eski yol-ezgi.m4a'dan çıkarıldı (skor.json). D Dorian, 3/4, 88 BPM, 74 ölçü = döngü 6675108 örnek @44.1k.
# Bölümler: 0-3 giriş · 4-19 flüt teması · 20-35 korno + yaylı itiş · 36-51 obua sakin ara · 52-67 tutti doruk · 68-73 dönüş
import json, sys, random, glob, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt

SR=44100; BPM=88.0; E=60/BPM/2; BAR=6*E; NB=74
DONGU=int(round(18*6*(60/88)*SR)); KUYRUK=int(12*SR)
R=random.Random(11); NR=np.random.default_rng(11)
IX=json.load(open('/home/claude/muzik/indeks.json'))
SK=json.load(open('/home/claude/muzik/skor.json'))
MEL=SK['mel']; CH=SK['ch']

# --- akor düzeltme: tespit edilen akorlar kaba; ezgiyle çatışmayan yumuşak bir dizi (4 ölçülük kalıplar) ---
AK={'Dm':[2,5,9],'Am':[9,0,4],'G':[7,11,2],'F':[5,9,0],'C':[0,4,7],'Em':[4,7,11],'Bb':[10,2,5]}
KOK={'Dm':38,'Am':45,'G':43,'F':41,'C':36,'Em':40,'Bb':46}

def melodi_notalari(b):
    return [n for n in MEL if n[0]//6==b]
def akor_sec(b):
    # ölçüdeki ezgi seslerine en çok uyan akor (tespit edilen akora küçük öncelik)
    pcs=[n[2]%12 for n in melodi_notalari(b) for _ in range(n[1])]
    best=None
    for ad,ps in AK.items():
        if ad=='Bb': continue
        s=sum(1 for p in pcs if p in ps)-0.5*sum(1 for p in pcs if (p-ps[0])%12 in (1,6))
        s+=1.5 if ad==CH[b] else 0
        s+=0.6 if ad=='Dm' else 0
        if best is None or s>best[0]: best=(s,ad)
    return best[1]
AKOR=[akor_sec(b) for b in range(NB)]
for b in (0,1,2,3,72,73): AKOR[b]='Dm'

# --- örnek yükleme ---
_cache={}
def yukle(f):
    if f not in _cache:
        y,sr=sf.read(f,always_2d=True,dtype='float32')
        if y.shape[1]==1: y=np.repeat(y,2,1)
        if sr!=SR:
            n=int(len(y)*SR/sr); x=np.linspace(0,len(y)-1,n); y=np.stack([np.interp(x,np.arange(len(y)),y[:,c]) for c in (0,1)],1).astype('float32')
        a=np.abs(y).max(1); pk=a.max() or 1
        i0=int(np.argmax(a>0.03*pk)); i0=max(0,i0-int(0.004*SR))
        y=y[i0:]/pk
        _cache[f]=y
    return _cache[f]

def sec(enst,midi,vel):
    L=IX[enst]; d=min(abs(x['midi']-midi) for x in L)
    aday=[x for x in L if abs(x['midi']-midi)==d]
    # hız katmanı: v1 yumuşak, v2/v3 güçlü varsayımı
    def vk(x):
        f=x['f']
        for k in ('_v3','_v2','_v1','_f','_mf','_mp','_pp'):
            if k in f: return {'_v1':0.3,'_v2':0.65,'_v3':0.95,'_f':0.9,'_mf':0.6,'_mp':0.4,'_pp':0.2}[k]
        return 0.6
    aday.sort(key=lambda x:(abs(vk(x)-vel),R.random()))
    return aday[0]

def nota(bus,enst,midi,t,sure,vel,att=0.02,rel=0.4,pan=0.0,ayar=0.0,vib=0.0):
    s=sec(enst,midi,vel); y=yukle(s['f'])
    oran=2**((midi+ayar-s['midi'])/12)
    n=int((sure+rel)*SR)
    pos=np.arange(n)*oran
    if vib: pos=pos+ (vib*SR/1000)*np.sin(2*np.pi*5.2*np.arange(n)/SR)*np.clip(np.arange(n)/SR/0.4,0,1)
    m=pos<len(y)-1; pos=pos[m]; n=len(pos)
    if n<64: return
    i=pos.astype(int); fr=(pos-i)[:,None]
    z=y[i]*(1-fr)+y[i+1]*fr
    env=np.ones(n,dtype='float32')
    na=max(1,int(att*SR)); env[:min(na,n)]=np.linspace(0,1,min(na,n))**1.5
    ns=int(sure*SR); nr=n-ns
    if nr>0 and ns<n: env[ns:]=np.cos(np.linspace(0,np.pi/2,nr))**2
    z=z*env[:,None]*vel
    g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.41
    z=z*g
    t0=int((t)*SR)
    if t0<0: z=z[-t0:]; t0=0
    e=min(len(bus),t0+len(z)); bus[t0:e]+=z[:e-t0]

def vurma(bus,f,t,vel,pan=0.0,ayar=0.0):
    y=yukle(f); oran=2**(ayar/12); n=int(len(y)/oran)-2
    pos=np.arange(n)*oran; i=pos.astype(int); fr=(pos-i)[:,None]
    z=(y[i]*(1-fr)+y[i+1]*fr)*vel
    g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.41
    z=z*g; t0=int(t*SR); e=min(len(bus),t0+len(z)); bus[t0:e]+=z[:e-t0]

def j(ms=9): return NR.normal(0,ms/1000)
N=DONGU+KUYRUK
B={k:np.zeros((N,2),dtype='float32') for k in ('ezg','ped','pes','arp','vur')}

def tb(b,k=0): return b*BAR+k*E   # ölçü b, sekizlik k

# --- dinamik eğri (ölçü başına 0..1) ---
DIN=np.zeros(NB)
for b in range(NB):
    if b<4: DIN[b]=0.35+0.05*b
    elif b<20: DIN[b]=0.55+0.01*(b-4)
    elif b<36: DIN[b]=0.68+0.012*(b-20)
    elif b<52: DIN[b]=0.5
    elif b<64: DIN[b]=0.75+0.015*(b-52)
    elif b<68: DIN[b]=1.0
    else: DIN[b]=0.8-0.07*(b-68)

def bolum(b):
    return 'giris' if b<4 else 'A' if b<20 else 'B' if b<36 else 'C' if b<52 else 'D' if b<68 else 'son'

