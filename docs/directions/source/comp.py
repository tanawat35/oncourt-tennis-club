import cv2,numpy as np
def it(p,st=1):
    v=cv2.VideoCapture(p);i=0
    while 1:
        ok,f=v.read()
        if not ok:return
        if i%st==0:yield i,f
        i+=1
X0,X1,Y0,Y1=560,1250,300,1080
C=[];few=[]
for i,f in it('c/v4s.mp4'):
    C.append(f[Y0:Y1,X0:X1].copy())
    if i%10==0:few.append(f)
for i,f in it('c/v4.mp4',4):C.append(f[Y0:Y1,X0:X1].copy())
C=np.stack(C);med=np.median(np.stack(few),0)
mc=med[Y0:Y1,X0:X1]
def cen(f):
    # shorts + legs over the blue floor: unambiguous
    h=f[480:700].astype(int);m=(h[...,2]>h[...,0]-10)&(np.abs(h-mc[480:700]).max(2)>50);x=np.nonzero(m)[1];return X0+np.median(x) if len(x)>300 else 830
c=np.array([cen(f) for f in C]);lo,hi=np.percentile(c,7),np.percentile(c,92);print(lo,hi,len(C))
ml=np.median(C[c<lo],0);mr=np.median(C[c>hi],0)
cv2.imwrite('c/ml.png',ml);cv2.imwrite('c/mr.png',mr);print(np.percentile(c,[3,7,50,92,97]))
w=np.clip((np.arange(X0,X1)-(lo+hi)/2)/20+.5,0,1)[None,:,None];bg=med.copy();bg[Y0:Y1,X0:X1]=mr*(1-w)+ml*w
bg=bg.astype(np.uint8);cv2.imwrite('c/bg2.png',bg)
want=[int(a) for a in __import__('sys').argv[1:]]
for i,f in it('c/v4.mp4'):
    if i not in want:continue
    d=np.abs(f.astype(np.float32)-bg).max(2);d[:, :600]=0;d=cv2.GaussianBlur(d,(3,3),0)
    m=(d>30).astype(np.uint8);m[:300]=0
    # floor shadow: same hue, darker
    hb=cv2.cvtColor(bg,cv2.COLOR_BGR2HSV).astype(int);hf=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(int)
    sh=(np.abs(hb[...,0]-hf[...,0])<7)&(hf[...,1]>110)&(hf[...,2]<=hb[...,2])&(np.arange(1080)[:,None]>760);m[sh]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m);k=1+np.argmax(st[1:,4]);x,y,ww,hh,_=st[k]
    big=np.zeros_like(m)
    for j in range(1,n):
        a=st[j]
        if j==k or (a[4]>45 and a[0]<x+ww+90 and a[0]+a[2]>x-110 and a[1]>y-90 and a[1]<y+hh):big[lab==j]=1
    core=cv2.erode((lab==k).astype(np.uint8),np.ones((7,7),np.uint8))
    gc=np.full(m.shape,cv2.GC_BGD,np.uint8);near=cv2.dilate(big,np.ones((9,9),np.uint8));gc[near>0]=cv2.GC_PR_BGD;gc[big>0]=cv2.GC_PR_FGD;gc[core>0]=cv2.GC_FGD
    a,b=max(0,x-130),max(0,y-100);r=(slice(b,1080),slice(a,x+ww+130))
    g2=gc[r].copy();cv2.grabCut(f[r].copy(),g2,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
    al=np.zeros(m.shape,np.float32);al[r]=((g2==1)|(g2==3)|((big[r]>0)&(d[r]>60))).astype(np.float32)
    # fill interior holes
    cs,_=cv2.findContours((al>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    al=cv2.GaussianBlur(al,(5,5),0);al=np.clip((al-.25)/.65,0,1)
    print(i,x,y,ww,hh)
    out=np.dstack([f,(al*255).astype(np.uint8)]);cv2.imwrite(f'c/p{i}.png',out[b:1080,a:x+ww+130]);open(f'c/p{i}.txt','w').write(f'{a} {b} {x} {ww}')
