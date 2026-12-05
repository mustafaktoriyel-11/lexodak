import cv2, numpy as np, sys
def cizgiler(png):
    g=cv2.imread(png, cv2.IMREAD_GRAYSCALE)
    b=(g<205).astype(np.uint8)
    b=cv2.dilate(b, np.ones((3,1),np.uint8))          # eğik/dalgalı kalem çizgisini kalınlaştır
    k=cv2.getStructuringElement(cv2.MORPH_RECT,(36,1))
    h=cv2.morphologyEx(b, cv2.MORPH_OPEN, k)           # sadece uzun yatay koşular kalır
    n,lab,st,_=cv2.connectedComponentsWithStats(h)
    seg=[(x,y,w,hh) for x,y,w,hh,a in st[1:] if w>=36 and hh<=8]
    return g,seg
if __name__=='__main__':
    g,seg=cizgiler(sys.argv[1]); c=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR)
    for x,y,w,h in seg: cv2.rectangle(c,(x,y),(x+w,y+h),(0,0,255),2)
    cv2.imwrite(sys.argv[2], cv2.resize(c,None,fx=.5,fy=.5)); print(len(seg))
