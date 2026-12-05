# Örnek seslerin gerçek perdesini ölç (dosya adındaki oktav adlandırmasına güvenmeden) -> indeks.json
import json, glob, os, re, sys, numpy as np, librosa, soundfile as sf
K='/home/claude/muzik/vsco'
ENS={
 'vln':'Strings/Violin Section/susVib','vla':'Strings/Viola Section/susvib','vc':'Strings/Cello Section/susvib',
 'vc_spic':'Strings/Cello Section/spic','vln_spic':'Strings/Violin Section/Spic','vc_pizz':'Strings/Cello Section/pizzT',
 'cb':'Strings/Solo Contrabass/SusVib','cb_pizz':'Strings/Solo Contrabass/Pizz','harp':'Strings/Harp',
 'hn':'Brass/F Horn/sus','fl':'Woodwinds/Flute/expvib','fl2':'Woodwinds/Flute/susvib','cl':'Woodwinds/Clarinet/susLong','ob':'Woodwinds/Oboe/Vib'}
out={}
for k,d in ENS.items():
    L=[]
    for f in sorted(glob.glob(os.path.join(K,d,'*.wav'))):
        y,sr=sf.read(f,always_2d=True); y=y.mean(1)
        a=int(0.15*sr); seg=y[a:a+int(0.8*sr)]
        if len(seg)<2048: seg=y[:int(0.8*sr)]
        f0,vf,_=librosa.pyin(seg.astype(float),fmin=28,fmax=2500,sr=sr,frame_length=4096)
        m=librosa.hz_to_midi(f0[vf]) if vf.sum()>3 else []
        nm=re.search(r'_([A-G]#?)(-?\d)',os.path.basename(f))
        ad=librosa.note_to_midi(nm.group(1)+nm.group(2)) if nm else None
        med=float(np.median(m)) if len(m) else None
        # isimden gelen perde ile ölçülen arasında oktav farkı olabilir: ölçülen, isme en yakın 12'nin katıyla düzeltilir
        if med is not None and ad is not None:
            o=round((med-ad)/12); est=ad+12*o
            if abs(med-est)>0.6: est=round(med)
        else: est=ad if med is None else round(med)
        L.append({'f':f,'midi':est,'olcu':med,'ad':ad,'sr':sr,'sn':len(y)/sr,'pk':float(np.abs(y).max())})
    out[k]=L; print(k,len(L),sorted(set(x['midi'] for x in L))[:3],'...',sorted(set(x['midi'] for x in L))[-2:],'oktavfark:',sorted(set(round(((x['midi'] or 0)-(x['ad'] or 0))/12) for x in L)),flush=True)
json.dump(out,open('/home/claude/muzik/indeks.json','w'))
