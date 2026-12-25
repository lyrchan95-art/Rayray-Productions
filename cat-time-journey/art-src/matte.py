import numpy as np,onnxruntime as ort,cv2
from PIL import Image
im=np.asarray(Image.open('sheet.webp').convert('RGB'))
B={'girl':(25,45,365,1090),'back':(370,45,645,492),'girlbook':(300,480,640,892),'sis':(645,45,1035,892),'h1':(1030,40,1210,198),'h2':(1205,40,1375,198),'h3':(1050,188,1212,340),'h4':(1213,188,1365,342),'lean':(1000,335,1320,805),'sit':(1412,70,1680,485),'stand':(1718,68,1960,312),'nap':(1705,325,1980,485),'nap2':(1730,495,1960,660)}
o=ort.SessionOptions();o.intra_op_num_threads=1
s=ort.InferenceSession('dl/anime.onnx',o);nm=s.get_inputs()[0].name
for k,(a,b,c,d) in B.items():
    q=im[b:d,a:c];h,w=q.shape[:2];r=1024/max(h,w)*.94;nh_,nw=int(h*r),int(w*r)
    cv=np.full((1024,1024,3),[250,247,240],np.uint8);y,x=(1024-nh_)//2,(1024-nw)//2;cv[y:y+nh_,x:x+nw]=cv2.resize(q,(nw,nh_),interpolation=cv2.INTER_CUBIC)
    t=((cv/255.-[.485,.456,.406])).astype(np.float32).transpose(2,0,1)[None]
    m=s.run(None,{nm:t})[0][0,0];m=(m-m.min())/(m.max()-m.min())
    m=m[y:y+nh_,x:x+nw];np.save(f'm_{k}.npy',cv2.resize(m,(w*2,h*2)))
    g=cv2.resize(m,(w,h))[...,None];Image.fromarray((q*g+np.array([230,90,160])*(1-g)).astype(np.uint8)).save(f'm_{k}.png')
