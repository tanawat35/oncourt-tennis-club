import cv2,numpy as np
bg=cv2.imread('c/bg2.png').astype(np.float32)
# remove the bystander on the left with a column patch, then tone the hall to the club's banner purple
def tone(img,lo=(58,16,24),hi=(255,196,206),g=1.15,k=1.0):
    L=cv2.cvtColor(np.clip(img,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    L=np.clip(L,0,1)**g*k
    lo=np.array(lo,np.float32);mid=np.array((168,52,86),np.float32);hi=np.array(hi,np.float32)
    a=np.clip(L*2,0,1)[...,None];b=np.clip(L*2-1,0,1)[...,None]
    return (lo+(mid-lo)*a)*(1-b)+hi*b
clean=bg.copy();m=np.zeros(bg.shape[:2],np.uint8);m[655:862,425:612]=255
clean=cv2.inpaint(clean.astype(np.uint8),m,9,cv2.INPAINT_TELEA).astype(np.float32)

def extra(f,al,x,ww,box=None):
    mag=cv2.GaussianBlur(np.abs(f-bg).max(2),(0,0),.9)
    w=np.clip((mag-20)/26,0,1)*(1-np.clip(al*1.6,0,1))
    m=(w>.35).astype(np.uint8)
    if box is None:
        keep=np.zeros_like(m);keep[400:900,max(600,x-60):x+ww+60]=1
    else:
        keep=np.zeros_like(m)
        for a,b,c,d in box:keep[b:d,a:c]=1
    m*=keep
    n,lab,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)))
    ok=np.zeros_like(m)
    for j in range(1,n):
        if st[j,4]>70:ok[lab==j]=1
    return w*cv2.GaussianBlur(ok.astype(np.float32),(0,0),1)
BOX={232:[(700,690,800,800)],256:[(590,640,720,800)],265:[(610,730,740,930)],276:[(820,440,985,620),(900,700,1010,790)],280:[(790,470,905,600)],296:[(700,600,730,601)]}
def despill(f):
    # court blue seen through strings or on the cut-out edge takes the hall tone
    h=cv2.cvtColor(np.clip(f,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
    m=(np.abs(h[...,0]-105)<14)*np.clip((h[...,1]-70)/60,0,1)*np.clip((h[...,2]-95)/40,0,1)
    m=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)[...,None];return f*(1-m)+tone(f,lo=(58,16,24),g=1.25)*m
def matte(p,a0,b0):
    al=np.zeros((1080,1920),np.float32);al[b0:b0+p.shape[0],a0:a0+p.shape[1]]=p[...,3]/255.
    b=(al>.5).astype(np.uint8);n,lab,st,_=cv2.connectedComponentsWithStats(b);k=1+np.argmax(st[1:,4]);b=(lab==k).astype(np.uint8)
    b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(9,9)))
    b=cv2.erode(b,np.ones((3,3),np.uint8),iterations=1).astype(np.float32)
    g=cv2.GaussianBlur(b,(0,0),2.6);return np.clip((g-.42)/.3,0,1)
yy,xx=np.mgrid[0:1080,0:1920].astype(np.float32)
base=tone(clean)
top=np.clip((560-yy)/430,0,1)[...,None];base=base*(1-.62*top)+np.array((52,15,24),np.float32)*.62*top
base=cv2.GaussianBlur(base,(0,0),1.1)
v=cv2.VideoCapture('c/v4.mp4');FR={};i=0
P=[(232,430),(256,700),(265,905),(276,1140),(280,1375),(296,1600)]
want=[q[0] for q in P]
while len(FR)<len(want):
    ok,f=v.read()
    if i in want:FR[i]=f.astype(np.float32)
    i+=1
out=base.copy()
for n,(k,cx) in enumerate(P):
    f=FR[k];p=cv2.imread(f'c/p{k}.png',-1);a0,b0,x,ww=map(int,open(f'c/p{k}.txt').read().split())
    al=matte(p,a0,b0)
    xs=np.nonzero(al[930:1060].max(0)>.5)[0];bx=xs.mean();s=int(cx-bx);M=np.float32([[1,0,s],[0,1,0]])
    al=np.maximum(al,extra(f,al,x,ww,BOX[k]))
    f=despill(f)
    f2=cv2.warpAffine(f,M,(1920,1080));a2=cv2.warpAffine(al,M,(1920,1080))[...,None]
    if n==3:c=np.clip((f2-20)*1.12,0,255)
    else:
        t=tone(f2,lo=(66,18,30),g=.9);c=t*.55+f2*np.array((.52,.40,.46),np.float32)
    # contact shadow
    sh=np.exp(-(((xx-cx)/150)**2+((yy-1046)/16)**2))[...,None]*.5;out=out*(1-sh)+np.array((60,14,22),np.float32)*sh
    out=out*(1-a2)+c*a2
cv2.imwrite('c/strobe.jpg',np.clip(out,0,255).astype(np.uint8)[:,96:1824],[1,94])
# single phase, held
k=265;f=FR[k];p=cv2.imread(f'c/p{k}.png',-1);a0,b0,x,ww=map(int,open(f'c/p{k}.txt').read().split())
al=matte(p,a0,b0);al=np.maximum(al,extra(f,al,x,ww,BOX[k]))
o=tone(clean)*.8;o=cv2.GaussianBlur(o,(0,0),2.4)
sh=np.exp(-(((xx-745)/120)**2+((yy-1052)/15)**2))[...,None]*.5;o=o*(1-sh)+np.array((50,12,20),np.float32)*sh
f=despill(f);sharp=f+(f-cv2.GaussianBlur(f,(0,0),1.6))*.5
o=o*(1-al[...,None])+np.clip((sharp-12)*1.1,0,255)*al[...,None]
o=np.clip(o,0,255).astype(np.uint8)[395:1080,150:1246];cv2.imwrite('c/hold.jpg',cv2.resize(o,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC),[1,93])
