import numpy as np,cv2
from PIL import Image
im=np.zeros((2250,4000,3),np.uint8)
import glob,re
for f in glob.glob('tiles/*.npy'):
    y,x=map(int,re.findall(r'\d+',f.split('/')[1]));t=np.load(f);im[y*2:y*2+t.shape[0],x*2:x*2+t.shape[1]]=t
def heal(x0,y0,x1,y1):
    p=im[y0*2:y1*2,x0*2:x1*2];f=p.astype(int);k=((f[...,2]>f[...,0]-4)&(f.max(2)>70)).astype(np.uint8)
    im[y0*2:y1*2,x0*2:x1*2]=cv2.inpaint(p.copy(),cv2.dilate(k,np.ones((5,5))),5,cv2.INPAINT_TELEA)
heal(266,142,309,162)
out='/home/user/Rayray-Productions/cat-time-journey/assets/'
B={'girl':(25,45,365,1090),'back':(370,45,645,492),'girlbook':(300,480,640,892),'sis':(645,45,1035,892),'h1':(1030,40,1210,198),'h2':(1205,40,1375,198),'h3':(1050,188,1212,340),'lean':(1000,335,1320,805),'sit':(1412,70,1680,485),'stand':(1718,68,1960,312),'nap':(1705,325,1980,485),'nap2':(1730,495,1960,660)}
cutout={'girl':[(300,560,365,935),(309,105,365,162)],'sit':[(1649,300,1680,322)],'h4':[(1306,296,1365,342)],'lean':[(1000,712,1320,805),(1300,335,1320,712)],'sis':[(645,884,1035,892)],'girlbook':[(300,884,640,892)]}
hair={'girl':(25,45,365,260),'back':(370,45,645,215),'girlbook':(300,480,570,685),'sis':(645,45,940,300),'h1':(1030,40,1210,198),'h2':(1205,40,1375,198),'h3':(1050,188,1212,340),'h4':(1213,188,1365,342),'lean':(1000,335,1320,545)}
for k,(a,b,c,d) in B.items():
    q=im[b*2:d*2,a*2:c*2].copy();m=np.load(f'm_{k}.npy').clip(0,1)
    m=np.clip((m-.12)/(.5 if k!='h4' else .3),0,1)
    for x0,y0,x1,y1 in cutout.get(k,[]):m[(y0-b)*2:(y1-b)*2,(x0-a)*2:(x1-a)*2]=0
    # keep the main figure only
    n,l,st,_=cv2.connectedComponentsWithStats((m>.3).astype(np.uint8));big=1+st[1:,4].argmax();keep=cv2.dilate((l==big).astype(np.uint8),np.ones((5,5)));m*=keep
    lum=q.astype(np.float32).min(2)
    if k in hair:
        x0,y0,x1,y1=hair[k];z=np.zeros(m.shape,bool);z[(y0-b)*2:(y1-b)*2,(x0-a)*2:(x1-a)*2]=1
        # paper trapped between strands: pale, reachable from outside
        pale=((lum>212)|(m<.5)).astype(np.uint8);n,l=cv2.connectedComponents(pale,connectivity=4)
        outer=np.unique(l[(m<.05)]);o=np.isin(l,outer)&(pale>0)&z
        near=cv2.dilate((m<.05).astype(np.uint8),np.ones((3,3)),iterations=16)>0
        w=np.clip((235-lum)/45,0,1);m=np.where(o&near,m*w,m)
    if k=='back':
        r=np.clip((m.shape[0]-60-np.arange(m.shape[0]))/110,0,1);m*=r[:,None]
    m=cv2.GaussianBlur(m,(0,0),.7)
    # defringe: pull colours outward from solid interior
    solid=(m>.92).astype(np.float32);f=q.astype(np.float32);num=cv2.GaussianBlur(f*solid[...,None],(0,0),2.5);den=cv2.GaussianBlur(solid,(0,0),2.5)[...,None]
    e=np.where(den>.02,num/np.maximum(den,.02),f);t=np.clip(m/.92,0,1)[...,None]**2;f=f*t+e*(1-t)
    A=(m*255).astype(np.uint8);ys,xs=np.where(A>12);s=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1)
    Image.fromarray(np.dstack([f.clip(0,255).astype(np.uint8),A])[s]).save(out+k+'.webp',quality=90,method=5)
    print(k,A[s].shape)
# family scene: torn-wash mask into paper
x0,y0,x1,y1=1040,690,2000,1125;q=im[y0*2:y1*2,x0*2:x1*2];h,w=q.shape[:2]
yy,xx=np.mgrid[0:h,0:w].astype(np.float32);r=np.random.default_rng(3);nz=sum(cv2.resize(r.random((n,n*2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*g for n,g in((5,.5),(14,.3),(40,.2)))-.5
left=xx/330;top=yy/120
# around the older sister's hair the picture is solid from its top edge
hx=np.exp(-((xx-(1385-x0)*2)/300)**2);top=np.maximum(top,hx*3*(yy/16).clip(0,1))
lb=(xx+ (yy-240)*1.1)/330;m=np.minimum(np.minimum(left,top),np.where(xx<620,lb,9));m=np.clip(m+nz*.7*(m<1.6),0,1);m*=1-np.clip((560-xx)/70,0,1)*np.clip((190-yy)/50,0,1);m=cv2.GaussianBlur(m,(0,0),5)
Image.fromarray(np.dstack([q,(m*255).astype(np.uint8)])).save(out+'family.webp',quality=88,method=5)
# storefront backdrop for the shop
q=im[694*2:985*2,1722*2:2000*2];h,w=q.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
nz=cv2.resize(np.random.default_rng(8).random((9,9)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)-.5
m=np.minimum(np.minimum(xx/130,(w-xx)/110),np.minimum(yy/60,(h-yy)/90));m=np.clip(m+nz*.5*(m<1.4),0,1)*np.clip(np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy))/14,0,1)
Image.fromarray(np.dstack([q,(cv2.GaussianBlur(m,(0,0),4)*255).astype(np.uint8)])).save(out+'store.webp',quality=88,method=5)
