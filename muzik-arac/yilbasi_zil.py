import json,glob,numpy as np,soundfile as sf
from scipy.signal import resample_poly,fftconvolve
SR=44100;E=60/88/2;BAR=6*E;N=6675108
V='/home/claude/muzik/vsco/'
S=json.load(open('/home/claude/lexodak/muzik-arac/skor.json'))
rng=np.random.default_rng(7)
def yukle(f):
    x,sr=sf.read(f,dtype='float32')
    if x.ndim==1:x=np.stack([x,x],1)
    if sr!=SR:x=resample_poly(x,SR,sr,axis=0).astype('float32')
    return x/max(1e-6,float(abs(x).max()))
GL={}
for f in glob.glob(V+'Percussion/Glock/*.wav'):
    n=f.split('_')[-1][:-4];nm={'C':0,'G':7}[n[0]];o=int(n[1:]);GL[12*(o+1)+nm]=yukle(f)
TRI=[yukle(f) for f in glob.glob(V+'VSCO 1 Percussion/varMetal/triangle/1/*.wav')]
NEP=[yukle(f) for f in sorted(glob.glob(V+'Miscellania Raw/Misc 2/NepaleseBells/fx*_short_*.wav'))]
BT=[yukle(f) for f in sorted(glob.glob(V+'Percussion/BellTree_*.wav'))]
out=np.zeros((N+SR*6,2),'float32')
def koy(x,t,g,pan=0):
    i=int(t*SR);
    if i<0:return
    L=np.cos((pan+1)*np.pi/4)*1.414;R=np.sin((pan+1)*np.pi/4)*1.414
    y=x*g;out[i:i+len(y),0]+=y[:len(out)-i,0]*L;out[i:i+len(y),1]+=y[:len(out)-i,1]*R
def glock(midi,t,g,pan=0):
    b=min(GL,key=lambda m:abs(m-midi));r=2**((midi-b)/12)
    x=GL[b];n=int(len(x)/r);idx=np.arange(n)*r
    y=np.stack([np.interp(idx,np.arange(len(x)),x[:,c]) for c in (0,1)],1).astype('float32')
    koy(y,t+rng.normal(0,.006),g,pan)
def bolum(b):
    return 'giris' if b<4 else 'tema' if b<20 else 'korno' if b<36 else 'obua' if b<52 else 'tutti' if b<68 else 'donus'
# 1) Glockenspiel ezgiyi bir oktav ustten katlar (tema, tutti, donus); obua bolumunde sus
for st,du,m in S['mel']:
    t=st*E;b=int(t//BAR);bl=bolum(b)
    if bl in('tema','donus'):glock(m+12,t,.28,-.15)
    elif bl=='tutti':glock(m+12,t,.30,-.15)
    elif bl=='korno' and du>=4:glock(m+12,t,.22,-.15)
# 2) Nepal canlari (kizak zili dokusu): korno ve tutti bolumlerinde 2. ve 3. vurusta
for b in range(74):
    bl=bolum(b)
    if bl in('korno','tutti'):
        for k in (2,4):
            koy(NEP[rng.integers(len(NEP))],b*BAR+k*E+rng.normal(0,.01),.27 if bl=='korno' else .26,.35)
# 3) Ucgen: tutti'de her olcu basi, kornoda iki olcude bir
for b in range(74):
    bl=bolum(b)
    if bl=='tutti' or (bl=='korno' and b%2==0):koy(TRI[rng.integers(len(TRI))],b*BAR,.30 if bl=='tutti' else .2,.5)
# 4) Can agaci gecislerde
for b in (4,20,52,68):koy(BT[rng.integers(len(BT))],b*BAR-0.9,.35,-.4)
# salon yankisi
ir=rng.normal(0,1,(int(SR*2.2),2)).astype('float32')*np.exp(-np.linspace(0,7,int(SR*2.2)))[:,None]
ir/=np.sqrt((ir**2).sum(0))
yank=np.stack([fftconvolve(out[:,c],ir[:,c])[:len(out)] for c in (0,1)],1)
zil=out*.8+yank*.35
# kuyrugu basa katla (dongu)
zil[:len(zil)-N]+=zil[N:];zil=zil[:N]
yol,_=sf.read('yol.wav',dtype='float32');yol=yol[:N]
rz=np.sqrt((zil**2).mean());ry=np.sqrt((yol**2).mean());print('rms yol',20*np.log10(ry),'zil',20*np.log10(rz))
mix=yol+zil
pk=np.abs(mix).max();print('tepe',pk)
if pk>0.98:mix*=0.98/pk
sf.write('yilbasi.wav',mix,SR,subtype='FLOAT')
