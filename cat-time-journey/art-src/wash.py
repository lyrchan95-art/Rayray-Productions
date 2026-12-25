import numpy as np,cv2,glob,sys,os
from PIL import Image
cv2.setNumThreads(1)
out='/home/user/Rayray-Productions/cat-time-journey/assets/'
PAPER=np.array([251,247,239],np.float32)
def noise(h,w,cells,seed):
    r=np.random.default_rng(seed);n=np.zeros((h,w),np.float32);g=1;t=0
    for c in cells:
        a=r.random((max(2,h//c+2),max(2,w//c+2))).astype(np.float32);n+=cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC)*g;t+=g;g*=.6
    return n/t-.5
def kuwahara(f,r):
    k=r+1;sq=(f**2).sum(2);best=None;res=None
    for ax,ay in((0,0),(r,0),(0,r),(r,r)):
        m=cv2.blur(f,(k,k),anchor=(ax,ay));v=cv2.blur(sq,(k,k),anchor=(ax,ay))-(m**2).sum(2)
        if best is None:best,res=v,m
        else:q=v<best;best=np.where(q,v,best);res=np.where(q[...,None],m,res)
    return res
def wash(path):
    n=os.path.basename(path)[:-4];kind=n.split('-')[0];seed=sum(map(ord,n))
    im=np.asarray(Image.open(path).convert('RGBA'),np.float32);h,w=im.shape[:2]
    a=im[...,3:]/255;f=im[...,:3]*a+PAPER*(1-a)
    amp={'scene':5,'isle':3,'roof':3,'g':2.2,'i':1.8}[kind]
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);dx=noise(h,w,(38,14),seed)*amp*2;dy=noise(h,w,(38,14),seed+1)*amp*2
    f=cv2.remap(f,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT);a=cv2.remap(a,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    r={'scene':6,'isle':2,'roof':2,'g':2,'i':2}[kind];p=kuwahara(f,r)
    # keep a soft pencil line from the original over the paint
    ln=np.clip((cv2.GaussianBlur(f,(0,0),3)-f).mean(2,keepdims=True)/60,0,1)*(.34 if kind=='scene' else .75);p=p*(1-ln)+f*ln
    # wet edge: pigment gathers at borders
    p-=np.clip(cv2.GaussianBlur(p,(0,0),7)-p,-0,24)*.35
    g=p.mean(2,keepdims=True);sat={'scene':.62,'isle':.74,'roof':.76,'g':.9,'i':.84}[kind];p=g+(p-g)*sat
    lift={'scene':.3,'isle':.1,'roof':.08,'g':.04,'i':.04}[kind];p=p*(1-lift)+PAPER*lift
    pig=noise(h,w,(150,60,22),seed+2)[...,None]*{'scene':(22 if 'room' in n else 30),'isle':44,'roof':40,'g':34,'i':30}[kind];p+=pig
    gr=np.random.default_rng(seed).normal(0,1,(h,w)).astype(np.float32);gr=cv2.GaussianBlur(gr,(0,0),.8)*9;p+=gr[...,None]*.8
    p=p.clip(0,255)
    if kind=='scene':
        Image.fromarray(p.astype(np.uint8)).save(out+n+'.webp',quality=80,method=4)
    else:
        a=np.clip(a.reshape(h,w)*255,0,255);Image.fromarray(np.dstack([p,a]).astype(np.uint8)).save(out+n+'.webp',quality=86,method=4)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(3) as P:P.map(wash,sorted(glob.glob('raw/*.png')),chunksize=2)
    n=512;r=np.random.default_rng(1);t=np.zeros((n,n),np.float32)
    F=np.fft.rfft2(r.normal(0,1,(n,n)));fy=np.fft.fftfreq(n)[:,None];fx=np.fft.rfftfreq(n)[None];q=np.hypot(fx,fy)+1e-3
    t=np.fft.irfft2(F*(q**-.9)*(q>.006)).astype(np.float32);t/=t.std();Image.fromarray((PAPER+t[...,None]*1.6).clip(0,255).astype(np.uint8)).save(out+'paper.webp',quality=88)
    # sea wash for the map: blue pigment blooms on paper
    H,W=1000,1600;m=noise(H,W,(420,170,60,20),5);e=np.clip((m+.06)*4.2,0,1);rim=np.exp(-((e-.12)/.09)**2)*.22;k=(e*.62+rim)[...,None]
    c=PAPER*(1-k)+np.array([166,200,224],np.float32)*k+noise(H,W,(9,4),8)[...,None]*7
    Image.fromarray(c.clip(0,255).astype(np.uint8)).save(out+'wash.webp',quality=84)
