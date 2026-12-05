"""Altı çizili kitap -> referans: kalem çizgisi (morfolojik yatay koşu) + tesseract kelime kutuları.
Kullanım: python3 alticizili.py <klasör>  (klasörde c-NN.png ve t-NN.tsv)"""
import sys, csv, glob, re, numpy as np
sys.path.insert(0, '/home/claude/ozet-test'); from cizgibul import cizgiler
def kelimeler(tsv):
    W=[]
    for r in csv.DictReader(open(tsv), delimiter='\t', quoting=csv.QUOTE_NONE):
        if r['level']=='5' and r['text'].strip() and float(r['conf'])>=0:
            W.append(dict(k=(int(r['block_num']),int(r['par_num']),int(r['line_num'])),x=int(r['left']),y=int(r['top']),w=int(r['width']),h=int(r['height']),t=r['text']))
    return W
def isaretle(png,tsv):
    g,seg=cizgiler(png); W=kelimeler(tsv)
    if not W: return []
    mh=float(np.median([w['h'] for w in W]))
    for w in W:
        y0=w['y']+w['h']-0.35*mh; y1=w['y']+w['h']+0.85*mh
        kap=np.zeros(w['w']+1,bool)
        for x,y,sw,sh in seg:
            if y1>=y+sh/2>=y0:
                a=max(x,w['x']); b=min(x+sw,w['x']+w['w'])
                if b>a: kap[a-w['x']:b-w['x']]=True
        w['c']=kap.mean()>=0.3
    # satır sırası
    W.sort(key=lambda w:(w['k'],w['x']))
    # satır içinde 2 kelimeye kadar boşlukları doldur
    for i in range(1,len(W)-1):
        if not W[i]['c'] and W[i-1]['c'] and W[i-1]['k']==W[i]['k']:
            for j in (i+1,i+2):
                if j<len(W) and W[j]['k']==W[i]['k'] and W[j]['c']: W[i]['c']=True; break
    return W
if __name__=='__main__':
    d=sys.argv[1]; metin=[]
    for png in sorted(glob.glob(d+'/c-*.png')):
        n=png.split('-')[-1][:-4]
        for w in isaretle(png, f'{d}/t-{n}.tsv'): metin.append((w['t'],w['c']))
    # cümlelere böl
    cum=[];cur=[]
    for t,c in metin:
        cur.append((t,c))
        if re.search(r'[.!?:]["”»)]?$',t) and not re.fullmatch(r'(m|s|bkz|vd|md|age|agm|T|E|K|No|p|C|vs)\.',t): cum.append(cur);cur=[]
    if cur: cum.append(cur)
    say=0
    for c in cum:
        n=len(c); u=sum(1 for _,x in c if x)
        if n>=4 and u/n>=0.35:
            print(' '.join(t for t,_ in c)); say+=1
    print(f'# {say} cümle / {len(cum)}', file=sys.stderr)
