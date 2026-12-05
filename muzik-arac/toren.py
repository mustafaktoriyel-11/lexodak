# Hukukçunun Ufku · rütbe töreni fanfarı (~22 sn, bir kez çalar)
# Timpani rulosu ve zil kabarmasıyla açılır; korno + trompet fanfarı (yol temasının G-A-B yükselişi), trombon akorları,
# yaylı tremolo, çello itişi; sonda Re majör (Dorian'dan pikardi aydınlanması) tutti + gong + harp glisandosu, uzun salon kuyruğu.
import sys, glob, numpy as np, soundfile as sf, librosa
from scipy.signal import fftconvolve, butter, sosfilt
sys.path.insert(0,'/home/claude/muzik/arac')
import _ortak_tap as O
from _ortak_tap import SR, nota, vurma, yukle, NR, R

BPM=72.0; Q=60/BPM; T0=1.25            # vuruş süresi; fanfar 1,25 sn'lik timpani rulosundan sonra başlar
UZ=int(22.0*SR)
B={k:np.zeros((UZ+int(2*SR),2),dtype='float32') for k in ('bak','yay','vur','arp')}
def t(b): return T0+b*Q
def j(ms=7): return NR.normal(0,ms/1000)

# --- akorlar (vuruş aralıkları): D boş beşli → F → G → C → A (C# ile) → D majör ---
AKD=[(0,4,[38,45,50,57]),(4,6,[41,48,53,57,60]),(6,8,[43,50,55,59,62]),(8,10,[36,43,48,52,55]),(10,12,[45,52,57,61,64]),(12,20,[38,45,50,54,57,62,66])]
# --- fanfar ezgisi (başlangıç vuruşu, süre, perde) ---
EZ=[(0,1,62),(1,.5,69),(1.5,.5,69),(2,2,74),(4,.5,72),(4.5,.5,71),(5,1,69),(6,.5,67),(6.5,.5,69),(7,1,71),(8,1,72),(9,1,74),(10,1.5,76),(11.5,.5,73),(12,5,74)]
for i,(b,d,m) in enumerate(EZ):
    v=0.75+0.05*min(b/12,1)*4/4+(0.15 if b>=12 else 0)
    son=b>=12
    # trompet ezgi, korno bir oktav altta (b>=8'den sonra kornolar ezgiyi destekler)
    nota(B['bak'],'tp',m,t(b)+j(),d*Q+(0.06 if not son else 0.4),v*0.85,att=0.025,rel=0.5 if not son else 1.2,pan=0.2)
    nota(B['bak'],'hn',m-12,t(b)+j(),d*Q+0.08+(1.0 if son else 0),v*0.8,att=0.04,rel=0.6 if not son else 1.5,pan=-0.2)
    if b>=8: nota(B['yay'],'vln',m,t(b)+j(9),d*Q+0.1+(1.2 if son else 0),v*0.45,att=0.06,rel=0.8,pan=0.4)
# korno 2: üçlü altında ikinci ses (fanfar dokusu)
for b,d,m in EZ[:12]:
    alt=m-3 if (m-3)%12 in (2,4,5,7,9,11,0) else m-4
    nota(B['bak'],'hn',alt-12,t(b)+j(),d*Q+0.06,0.45,att=0.05,rel=0.5,pan=-0.35)

# akor katmanı: trombonlar (alt), yaylı tremolo (üst), çello/kontrbas kökler
for a,z,ps in AKD:
    s=t(a); d=(z-a)*Q; son=a>=12
    for p in [x for x in ps if 36<=x<=60][:3]:
        nota(B['bak'],'tbn',p,s+j(),d+(2.5 if son else 0.05),0.55 if not son else 0.75,att=0.05,rel=0.7 if not son else 2.0,pan=-0.15)
    for p in [x+12 for x in ps if 55<=x+12<=84][:3]:
        nota(B['yay'],'vln_trem',p,s+j(9),d+(2.0 if son else 0.05),0.32 if not son else 0.42,att=0.12,rel=0.8 if not son else 2.0,pan=0.45)
    kok=ps[0]
    nota(B['yay'],'cb',kok-12 if kok-12>=26 else kok,s+j(4),d+(3.0 if son else 0.1),0.7,att=0.08,rel=1.0 if not son else 2.5,pan=0)
    nota(B['yay'],'vc',kok,s+j(4),d+(2.5 if son else 0.1),0.5,att=0.08,rel=1.0 if not son else 2.2,pan=-0.3)
# çello spiccato itişi (4–12. vuruşlar arası sekizlikler)
for k in range(16):
    b=4+k*0.5; kok=[x for a,z,x in AKD if a<=b<z][0][0]
    nota(B['yay'],'vc_spic',kok+(12 if k%4==2 else 0),t(b)+j(5),Q*0.45,0.5 if k%2==0 else 0.36,att=0.003,rel=0.12,pan=-0.35)

# --- vurmalılar ---
TH=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/Timpani/Timpani*_Hit_*.wav'))
TR=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/Timpani/Rolls/*_v5_*.wav'))
def perde(f):
    y=yukle(f).mean(1)[:int(0.6*SR)]
    f0,vf,_=librosa.pyin(y,fmin=40,fmax=300,sr=SR,frame_length=4096)
    return float(np.median(librosa.hz_to_midi(f0[vf]))) if vf.sum()>3 else None
TP=[(f,perde(f)) for f in TH[::2]]; TP=[x for x in TP if x[1]]
def timp(b,hedef,v):
    f,p=min(TP,key=lambda x:abs(x[1]-hedef)); vurma(B['vur'],f,t(b)+j(4),v,ayar=hedef-p)
if TR:  # açılış rulosu: kabararak fanfarın ilk vuruşuna bağlanır
    y=yukle(TR[0]); n=int(T0*SR)+int(0.15*SR); n=min(n,len(y))
    z=y[:n]*np.linspace(0.1,1,n)[:,None]**1.6*0.55; B['vur'][:n]+=z
for b,h,v in [(0,38,0.8),(2,45,0.6),(4,41,0.55),(6,43,0.55),(8,36,0.6),(10,45,0.7),(11,45,0.5),(11.5,45,0.55),(12,38,0.95)]:
    if TP: timp(b,h,v)
BD=sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/drums/bass/bdrum_ff_1.wav'))
for b,v in ((0,0.6),(12,0.85)):
    if BD: vurma(B['vur'],BD[0],t(b)+j(3),v)
CYM=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/susCymb1-cresc-Median*.wav'))
if CYM:
    y=yukle(CYM[0]); vurma(B['vur'],CYM[0],max(0,t(12)-len(y)/SR+0.08),0.5)
GONG=sorted(glob.glob('/home/claude/muzik/vsco/Percussion/gongHit_f.wav'))
if GONG: vurma(B['vur'],GONG[0],t(12)+0.02,0.5)
CRASH=sorted(glob.glob('/home/claude/muzik/vsco/VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose.wav'))
if CRASH: vurma(B['vur'],CRASH[0],t(12),0.35)
# harp glisandosu: doruk vuruşunda Re majör dizisi yukarı
dizi=[x for x in range(50,95) if x%12 in (2,4,6,7,9,11,1)]
for i,p in enumerate(dizi): nota(B['arp'],'harp',p,t(12)-0.05+i*0.022,0.6,0.35+0.25*i/len(dizi),att=0.002,rel=1.5,pan=-0.4+0.8*i/len(dizi))

# --- karıştırma ---
def sos(tip,f,o=2): return butter(o,f,btype=tip,fs=SR,output='sos')
def filt(x,s): return np.stack([sosfilt(s,x[:,0]),sosfilt(s,x[:,1])],1).astype('float32')
B['arp']=filt(B['arp'],sos('highpass',150))
def ir(rt=3.2,pre=0.025):
    n=int(rt*1.15*SR); tt=np.arange(n)/SR; out=[]
    for c in range(2):
        w=NR.normal(0,1,n); lo=sosfilt(sos('lowpass',2400),w)*np.exp(-6.9*tt/rt); hi=sosfilt(sos('highpass',2400),w)*np.exp(-6.9*tt/(rt*0.45))
        z=lo+0.35*hi; k=int(0.005*SR); z[:k]*=np.linspace(0,1,k); out.append(np.concatenate([np.zeros(int(pre*SR)),z]))
    m=max(len(o) for o in out); x=np.stack([np.pad(o,(0,m-len(o))) for o in out],1); return (x/np.sqrt((x**2).sum(0))).astype('float32')
IR=ir()
SEV={'bak':1.0,'yay':0.9,'vur':0.85,'arp':0.6}; GON={'bak':0.35,'yay':0.38,'vur':0.25,'arp':0.45}
L=len(B['bak'])
kuru=sum(B[k]*SEV[k] for k in B); gon=sum(B[k]*SEV[k]*GON[k] for k in B)
yank=np.stack([fftconvolve(gon[:,c],IR[:,c])[:L] for c in (0,1)],1).astype('float32')*2.2
mix=(kuru*0.8+yank)[:UZ]
mix=filt(mix,sos('lowpass',13000,1))
# sona doğru yumuşak sönüm (son 3 sn)
k=int(3*SR); mix[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]**2
m=mix.mean(1); mix*=10**(-19/20)/np.sqrt((m[:int(16*SR)]**2).mean())
pk=np.abs(mix).max(); tav=10**(-1/20)
if pk>tav: x=np.tanh(mix/pk*1.8)/np.tanh(1.8)*pk; mix=x*min(1,tav/np.abs(x).max())
sf.write(sys.argv[1] if len(sys.argv)>1 else '/home/claude/muzik/toren.wav',mix,SR,subtype='PCM_16')
print('sn',round(len(mix)/SR,2),'tepe',round(20*np.log10(np.abs(mix).max()),2),'timpani perdeleri',[round(p,1) for _,p in TP])
