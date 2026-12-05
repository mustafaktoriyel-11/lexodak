import cv2, numpy as np, sys
def cizgiler(png):
    g=cv2.imread(png, cv2.IMREAD_GRAYSCALE)
    b=(g<215).astype(np.uint8)
    b=cv2.dilate(b, np.ones((5,1),np.uint8))          # eğik/dalgalı kalem çizgisini kalınlaştır
    k=cv2.getStructuringElement(cv2.MORPH_RECT,(36,1))
    h=cv2.morphologyEx(b, cv2.MORPH_OPEN, k)           # sadece uzun yatay koşular kalır
    n,lab,st,_=cv2.connectedComponentsWithStats(h)
    seg=[]
    for i,(x,y,w,hh,a) in enumerate(st[1:],1):
        if w<36 or hh>10: continue
        m=(lab[y:y+hh,x:x+w]==i)
        px=g[y:y+hh,x:x+w][m]
        koyu=px[px<215]
        # baskı mürekkebi siyah (<90); kurşun/tükenmez kalem çizgisi daha açık
        if koyu.size and np.median(koyu)<105: continue
        seg.append((x,y,w,hh))
    return g,seg
if __name__=='__main__':
    g,seg=cizgiler(sys.argv[1]); c=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR)
    for x,y,w,h in seg: cv2.rectangle(c,(x,y),(x+w,y+h),(0,0,255),2)
    cv2.imwrite(sys.argv[2], cv2.resize(c,None,fx=.5,fy=.5)); print(len(seg))
