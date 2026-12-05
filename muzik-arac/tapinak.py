# Hukukçunun Ufku · tapınak müziği — yol ezgisinin (leitmotif) yarı hızda, içe dönük çeşitlemesi
# Yolun 4–19. ölçülerindeki tema, tapınakta yarı hızda solo çelloda; ikinci turda kemanlar çok kısık bir oktav üstte.
# Altında org gibi duran kısık yaylı ped, sürekli pes kontrbas D; tek tük harp, kısık gong, çan ağacı. Ritim/davul yok.
# 18 yavaş ölçü (3/4, 44 BPM'e denk), uzun taş salon yankısı (~4,5 sn). Uzunluk DONGU örnek (js/25-muzik.js TAP_DONGU ile aynı).
import sys, glob, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
sys.path.insert(0,'/home/claude/muzik/arac')
from _ortak_tap import *   # SR, E, MEL, AKOR, AK, KOK, nota, vurma, yukle, j, R, NR, DONGU, KUYRUK, N, B

ET=2*E; BT=6*ET; TB=18          # yavaş sekizlik, yavaş ölçü, ölçü sayısı
def tt(b,k=0): return b*BT+k*ET
KAY=2                            # tapınak ölçüsü = yol ölçüsü - 2 (yolun 4. ölçüsü tapınağın 2. ölçüsü)
def yak(b): return AKOR[min(max(b+KAY,4),19)] if b>=2 else 'Dm'
DIN=[0.5,0.55]+[0.6+0.012*i for i in range(8)]+[0.72+0.01*i for i in range(6)]+[0.6,0.5]

# --- 1) ezgi: yol temasının yarı hızı ---
for i,(s,d,m) in enumerate(MEL):
    yb=s//6
    if yb<4 or yb>19: continue
    b=yb-KAY; t=(s-KAY*6)*ET+j(10); sure=d*ET
    nx=MEL[i+1] if i+1<len(MEL) else None
    bag=nx and nx[0]==s+d
    v=DIN[b]*(0.8+0.05*min(d,4)+NR.normal(0,0.03))
    nota(B['ezg'],'vc',m-12,t,sure+(0.25 if bag else 0.1),v*0.95,att=0.16,rel=0.9,pan=-0.12,vib=0.0)
    if b>=10:   # ikinci tur: kemanlar çok kısık, bir oktav üstte (ezginin asıl perdesinde)
        nota(B['ezg'],'vln',m,t+0.03,sure+0.3,v*0.32,att=0.3,rel=1.0,pan=0.35)

# --- 2) ped, pes, harp ---
for b in range(TB):
    ak=yak(b); ps=AK[ak]; kok=KOK[ak]; d=DIN[b]; t=tt(b)
    # pes kontrbas D: her iki ölçüde yeniden, üst üste binerek sürekli (taşın derinliği)
    if b%2==0:
        nota(B['pes'],'cb',26,t+j(5),2*BT+0.6,0.62,att=1.2,rel=1.6,pan=0.0)
        nota(B['pes'],'vc',38,t+j(5),2*BT+0.6,0.2,att=1.4,rel=1.6,pan=-0.2)   # telefon hoparlörü için bir oktav üst
    # org gibi yaylı ped: viyola + keman, çok kısık, uzun atak
    for k,p in enumerate([x for x in range(53,70) if x%12 in ps][:3]):
        nota(B['ped'],'vla',p,t+j(25),BT+0.4,d*0.22,att=1.1,rel=1.4,pan=-0.05+0.12*k)
    for p in [x for x in range(66,80) if x%12 in ps][:2]:
        nota(B['ped'],'vln',p,t+j(25),BT+0.4,d*0.12,att=1.4,rel=1.5,pan=0.45)
    # harp: tek tük, ölçünün 1. ve 3. vuruşunda yüksek akor sesleri
    yuks=[x for x in range(62,88) if x%12 in ps]
    nota(B['arp'],'harp',R.choice(yuks[2:6]),t+j(8),ET*3,d*0.32,att=0.002,rel=1.8,pan=0.25)
    if b%2==1: nota(B['arp'],'harp',R.choice(yuks[4:8]),tt(b,4)+j(8),ET*2,d*0.24,att=0.002,rel=1.8,pan=0.4)

# --- 3) seyrek vurmalılar: gong, çan ağacı, timpani rulosu ---
GONG=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/gongHit_p.wav'))+sorted(glob.glob('/home/claude/muzik/vsco/Percussion/gongHit_mf.wav'))
CAN=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/BellTree_*.wav'))
TROL=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/Timpani/Rolls/*_v3_*.wav'))
if GONG: vurma(B['vur'],GONG[0],tt(0)+0.05,0.32); vurma(B['vur'],GONG[0],tt(10),0.24)
if CAN: vurma(B['vur'],CAN[0],tt(9,3),0.22,pan=0.3); vurma(B['vur'],CAN[-1],tt(16,0),0.18,pan=-0.3)
if TROL: vurma(B['vur'],TROL[0],tt(9,1),0.22)

# --- karıştırma: uzun taş salon yankısı, döngü katlama ---
def sos(tip,f,o=2): return butter(o,f,btype=tip,fs=SR,output='sos')
def filt(x,s): return np.stack([sosfilt(s,x[:,0]),sosfilt(s,x[:,1])],1).astype('float32')
B['ezg']=filt(B['ezg'],sos('highpass',60)); B['ped']=filt(B['ped'],sos('highpass',90)); B['arp']=filt(B['arp'],sos('highpass',120))
B['pes']=filt(B['pes'],sos('lowpass',900))
def ir(rt=4.5,pre=0.035):
    n=int(rt*1.15*SR); t=np.arange(n)/SR; out=[]
    for c in range(2):
        w=NR.normal(0,1,n)
        lo=sosfilt(sos('lowpass',2000),w)*np.exp(-6.9*t/rt); hi=sosfilt(sos('highpass',2000),w)*np.exp(-6.9*t/(rt*0.4))
        z=lo+0.3*hi; k=int(0.006*SR); z[:k]*=np.linspace(0,1,k)
        out.append(np.concatenate([np.zeros(int(pre*SR)),z]))
    m=max(len(o) for o in out); x=np.stack([np.pad(o,(0,m-len(o))) for o in out],1)
    return (x/np.sqrt((x**2).sum(0))).astype('float32')
IR=ir()
GON={'ezg':0.5,'ped':0.55,'pes':0.2,'arp':0.6,'vur':0.5}
SEV={'ezg':1.35,'ped':0.9,'pes':1.0,'arp':0.75,'vur':0.8}
kuru=sum(B[k]*SEV[k] for k in B); gonder=sum(B[k]*SEV[k]*GON[k] for k in B)
yank=np.stack([fftconvolve(gonder[:,c],IR[:,c])[:N] for c in (0,1)],1).astype('float32')*2.4
mix=kuru*0.7+yank
mix=filt(mix,sos('lowpass',11000,1))
lp=mix[:DONGU].copy(); k=min(KUYRUK,len(mix)-DONGU); lp[:k]+=mix[DONGU:DONGU+k]
rms=np.sqrt(np.convolve((lp**2).mean(1),np.ones(int(0.5*SR))/int(0.5*SR),'same'))+1e-6
g=np.minimum(1,(np.percentile(rms,90)/rms)**0.3); lp*=g[:,None]
# düzey: yeni yol müziğinden ~1,5 dB kısık (mono RMS -22 dBFS), tepe -1 dBFS
m=lp.mean(1); lp*=10**(-22/20)/np.sqrt((m**2).mean())
pk=np.abs(lp).max(); tav=10**(-1/20)
if pk>tav: lp=np.tanh(lp/pk*2.0)/np.tanh(2.0)*pk; lp*=min(1,tav/np.abs(lp).max())
sf.write(sys.argv[1] if len(sys.argv)>1 else '/home/claude/muzik/tapinak.wav',lp,SR,subtype='PCM_16')
print('uzunluk',len(lp),'sn',round(len(lp)/SR,3),'rms dBFS',round(20*np.log10(np.sqrt((lp**2).mean())),1))
