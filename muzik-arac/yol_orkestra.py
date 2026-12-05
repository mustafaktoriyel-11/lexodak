# Hukukçunun Ufku · sütunlu yol müziği — gerçek enstrüman örnekleriyle (VSCO-2 CE, CC0) yeniden düzenleme
# Ezgi ve akorlar eski yol-ezgi.m4a'dan çıkarıldı (skor.json). D Dorian, 3/4, 88 BPM, 74 ölçü = döngü 6675108 örnek @44.1k.
# Bölümler: 0-3 giriş · 4-19 flüt teması · 20-35 korno + yaylı itiş · 36-51 obua sakin ara · 52-67 tutti doruk · 68-73 dönüş
import json, sys, random, glob, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt

SR=44100; BPM=88.0; E=60/BPM/2; BAR=6*E; NB=74
DONGU=6675108; KUYRUK=int(9*SR)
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
B={k:np.zeros((N,2),dtype='float32') for k in ('yay','nef','kor','arp','vur','sol','pes')}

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

# --- 1) ezgi ---
for i,(s,d,m) in enumerate(MEL):
    b=s//6; bl=bolum(b); t=s*E+j(7); sure=d*E
    nx=MEL[i+1] if i+1<len(MEL) else None
    bag = nx and nx[0]==s+d          # bağlı (legato): bir sonraki nota hemen geliyorsa
    # cümle içi nefes: ölçünün ortası güçlü, uzun notalar biraz daha güçlü
    v=DIN[b]*(0.78+0.06*min(d,4)+NR.normal(0,0.03))
    if bl in ('A','son'):
        nota(B['sol'],'fl',m+12 if m<67 else m,t,sure+(0.12 if bag else 0),v*0.8,att=0.07,rel=0.35,pan=0.1)
        if bl=='A' and b>=12: nota(B['nef'],'cl',m-12 if m-12>=50 else m,t+0.01,sure+(0.12 if bag else 0),v*0.38,att=0.09,rel=0.3,pan=-0.25)
    elif bl=='B':
        nota(B['kor'],'hn',m-12,t,sure+(0.14 if bag else 0),v*0.95,att=0.08,rel=0.45,pan=-0.15)
        if b>=28: nota(B['yay'],'vln',m,t+0.015,sure+0.15,v*0.42,att=0.14,rel=0.5,pan=0.35)
    elif bl=='C':
        nota(B['sol'],'ob',m if m>=60 else m+12,t,sure+(0.1 if bag else 0),v*0.75,att=0.06,rel=0.35,pan=0.05)
    elif bl=='D':
        nota(B['yay'],'vln',m,t,sure+0.16,v*0.9,att=0.1,rel=0.5,pan=0.3)
        nota(B['yay'],'vln',m+12 if m+12<=86 else m,t+0.01,sure+0.16,v*0.45,att=0.12,rel=0.5,pan=0.45)
        nota(B['kor'],'hn',m-12,t+0.012,sure+0.14,v*0.75,att=0.09,rel=0.45,pan=-0.2)

# --- 2) eşlik: yaylı ped, harp arpeji, bas, ostinato, vurmalı ---
for b in range(NB):
    ak=AKOR[b]; ps=AK[ak]; kok=KOK[ak]; bl=bolum(b); d=DIN[b]; t=tb(b)
    sonraki=AKOR[(b+1)%NB]
    # bas: kontrbas + çello uzun kök (giriş ve sakin bölümde tek başına ped)
    nota(B['yay'],'cb',kok-12 if kok-12>=30 else kok,t+j(5),BAR+0.05,d*0.42,att=0.25,rel=0.6,pan=-0.3)
    if bl in ('giris','C','son'):
        nota(B['yay'],'vc',kok,t+j(5),BAR+0.05,d*0.38,att=0.3,rel=0.6,pan=-0.35)
    # yaylı ped: viyola (3'lü/5'li), A'da hafif, B/D'de keman da
    ust=[p for p in range(53,72) if p%12 in ps]
    if bl!='giris':
        for k,p in enumerate(ust[1:3]):
            nota(B['yay'],'vla',p,t+j(10),BAR+0.08,d*(0.28 if bl in ('A','C') else 0.36),att=0.35,rel=0.7,pan=0.05+0.1*k)
    if bl in ('B','D'):
        for p in [x for x in range(62,79) if x%12 in ps][:2]:
            nota(B['yay'],'vln',p,t+j(10),BAR+0.08,d*0.22,att=0.4,rel=0.7,pan=0.5)
    # harp arpeji (her bölümde; doruğa doğru incelir)
    if bl!='D' or b%2==0:
        sira=[x for x in range(kok,kok+31) if x%12 in ps]
        desen=[sira[0],sira[2],sira[3],sira[4],sira[5],sira[3]] if b%2==0 else [sira[0],sira[3],sira[5],sira[6] if len(sira)>6 else sira[5],sira[4],sira[2]]
        for k,p in enumerate(desen):
            v=d*(0.55 if k==0 else 0.4)*(1+NR.normal(0,0.08))*(0.7 if bl=='D' else 1)
            nota(B['arp'],'harp',p,tb(b,k)+j(6)+(0.006*k if k==0 else 0),E*2.5,v,att=0.002,rel=0.8,pan=-0.1+0.12*(k%3))
    # çello spiccato ostinatosu: macera itişi (B ve D)
    if bl in ('B','D'):
        o=[kok,kok,kok+7,kok,kok+12,kok+7]
        for k,p in enumerate(o):
            acc=1.0 if k==0 else 0.75 if k==3 else 0.6
            nota(B['yay'],'vc_spic',p,tb(b,k)+j(5),E*0.9,d*0.55*acc,att=0.003,rel=0.15,pan=-0.4)
        if bl=='D':
            for k,p in enumerate(o):
                nota(B['yay'],'vln_spic',p+24,tb(b,k)+j(5),E*0.8,d*0.28*(1.0 if k in (0,3) else 0.7),att=0.003,rel=0.12,pan=0.45)
    if bl=='C' and b%2==0:
        nota(B['yay'],'cb_pizz',kok-12 if kok-12>=28 else kok,t+j(4),E*2,d*0.6,att=0.002,rel=0.6,pan=-0.3)

# vurmalılar
DAV=sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/other/ethnic/giant/mallet/*.wav'))
DAVH=sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/other/ethnic/giant/hand/*_hit_mp_*.wav'))+sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/other/ethnic/giant/hand/*_hit_p_*.wav'))
TIMP=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/Timpani/Timpani*_Hit_*.wav'))
TROL=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/Timpani/Rolls/*.wav'))
CYM=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/susCymb1-cresc-*'))
CYM=[f for f in CYM if f.endswith('.wav')] or sorted(glob.glob('/home/claude/muzik/vsco/Percussion/susCymb1-cresc-*/*.wav'))
GONG=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/gongHit_*.wav'))
def ara(L,anah):
    x=[f for f in L if anah in f]; return x or L
for b in range(NB):
    bl=bolum(b); d=DIN[b]
    if bl in ('B','D'):
        vurma(B['vur'],R.choice(ara(DAV,'_f_')),tb(b,0)+j(4),d*0.75,pan=0.0)
        if b%2==1: vurma(B['vur'],R.choice(DAVH),tb(b,3)+j(6),d*0.4,pan=0.15)
        vurma(B['vur'],R.choice(DAVH),tb(b,5)+j(6),d*0.3,pan=-0.15)
    if bl=='D' and b%4==0 and TIMP:
        vurma(B['vur'],R.choice(TIMP),tb(b,0)+j(3),d*0.6,pan=-0.05)
    if bl=='C' and b%4==0:
        vurma(B['vur'],R.choice(ara(DAV,'_pp_')),tb(b,0)+j(4),0.35,pan=0)
# geçişler: giriş sonu ve doruk öncesi timpani rulosu, doruk girişinde zil kabarması + gong
if TROL:
    vurma(B['vur'],TROL[0],tb(3,0),0.35)
    vurma(B['vur'],TROL[-1],tb(62,0),0.55)
if CYM: vurma(B['vur'],CYM[0],max(0,tb(64)-len(yukle(CYM[0]))/SR+0.05),0.45)
if GONG: vurma(B['vur'],ara(GONG,'_p.')[0],tb(64,0),0.35)
if TROL: vurma(B['vur'],TROL[0],tb(19,3),0.3); vurma(B['vur'],TROL[0],tb(51,3),0.25)


# --- pes derinlik (yer yer): bölüm girişleri, B/D'de cümle başları, doruk boyunca ---
BD=sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/bass/bdrum_f*_1.wav'))+sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/bass/bdrum_ff_1.wav'))
PES=set([4,20,52])|set(b for b in range(20,36) if b%4==0)|set(b for b in range(52,68) if b%4==0)|set(range(60,68))
for b in sorted(PES):
    ak=AKOR[b]; kok=KOK[ak]; d=DIN[b]
    alt=kok-12 if kok-12>=26 else kok   # D1..G1: kontrbasın en pes bölgesi
    uz=BAR*(2 if b%4==0 and b<60 else 1)+0.1
    nota(B['pes'],'cb',alt,tb(b)+j(4),uz,d*0.75,att=0.18,rel=0.9,pan=0.0)
    nota(B['pes'],'vc',kok,tb(b)+j(4),uz,d*0.22,att=0.2,rel=0.8,pan=-0.2)   # telefon hoparlöründe de duyulsun diye bir oktav üstü
    if b>=60: nota(B['pes'],'hn',kok,tb(b)+0.02,BAR+0.1,d*0.35,att=0.12,rel=0.6,pan=-0.1)
    if BD and (b in (4,20,52) or b%4==0): vurma(B['vur'],R.choice(BD),tb(b,0)+j(3),d*0.5,pan=0.0)

# --- karıştırma: EQ, salon yankısı, döngü katlama ---
def sos(tip,f,o=2): return butter(o,f,btype=tip,fs=SR,output='sos')
def filt(x,s): return np.stack([sosfilt(s,x[:,0]),sosfilt(s,x[:,1])],1).astype('float32')
B['yay']=filt(B['yay'],sos('highpass',35))
B['nef']=filt(B['nef'],sos('highpass',120)); B['sol']=filt(B['sol'],sos('highpass',140))
B['arp']=filt(B['arp'],sos('highpass',70)); B['vur']=filt(B['vur'],sos('highpass',30))
# sentetik salon yanıtı (2,8 sn, 22 ms ön gecikme, yükseklerde daha hızlı sönen, sol/sağ bağımsız)
def ir(rt=2.8,pre=0.022):
    n=int(rt*1.2*SR); t=np.arange(n)/SR
    out=[]
    for c in range(2):
        w=NR.normal(0,1,n)
        lo=sosfilt(sos('lowpass',2500),w)*np.exp(-6.9*t/rt)
        hi=sosfilt(sos('highpass',2500),w)*np.exp(-6.9*t/(rt*0.45))
        z=lo+0.35*hi; z[:int(0.004*SR)]*=np.linspace(0,1,int(0.004*SR))
        z=np.concatenate([np.zeros(int(pre*SR)),z]); out.append(z)
    m=max(len(o) for o in out); x=np.stack([np.pad(o,(0,m-len(o))) for o in out],1)
    return (x/np.sqrt((x**2).sum(0))).astype('float32')
IR=ir()
GON={'pes':0.18,'yay':0.34,'nef':0.38,'kor':0.42,'arp':0.36,'vur':0.22,'sol':0.36}
SEV={'pes':1.0,'yay':0.9,'nef':0.9,'kor':1.25,'arp':0.5,'vur':0.8,'sol':1.55}
kuru=sum(B[k]*SEV[k] for k in B)
gonder=sum(B[k]*SEV[k]*GON[k] for k in B)
yank=np.stack([fftconvolve(gonder[:,c],IR[:,c])[:N] for c in (0,1)],1).astype('float32')*2.2
mix=kuru*0.8+yank
# hafif sıcaklık: 250 Hz civarı hafif dolgunluk, 7 kHz üstü yumuşatma
mix=mix+0.12*filt(mix,sos('bandpass',[160,380],1)); mix=filt(mix,sos('lowpass',12000,1))
# döngü: kuyruğu başa ekle (dikişsiz)
lp=mix[:DONGU].copy(); k=min(KUYRUK,len(mix)-DONGU); lp[:k]+=mix[DONGU:DONGU+k]
# yumuşak sıkıştırma (RMS izleyici) + tavan
rms=np.sqrt(np.convolve((lp**2).mean(1),np.ones(int(0.4*SR))/int(0.4*SR),'same'))+1e-6
hedef=np.percentile(rms,90); g=np.minimum(1,(hedef/rms)**0.35); lp*=g[:,None]
lp*=10**(-1/20)/np.abs(lp).max()
# ortalama ses düzeyi eski parçaya yakın: RMS -21 dBFS hedefi (tavan -1 dBFS)
r=np.sqrt((lp**2).mean()); hedefr=10**(-21/20)
if r<hedefr:
    lp*=hedefr/r; lp=np.tanh(lp*1.1)/np.tanh(1.1)*10**(-1/20)/max(1e-9,np.abs(np.tanh(lp*1.1)/np.tanh(1.1)).max())
sf.write(sys.argv[1] if len(sys.argv)>1 else '/home/claude/muzik/yol-orkestra.wav',lp,SR,subtype='PCM_16')
print('akorlar:',' '.join(AKOR))
print('uzunluk',len(lp),'rms dBFS',round(20*np.log10(np.sqrt((lp**2).mean())),1),'tepe',round(20*np.log10(np.abs(lp).max()),2))
