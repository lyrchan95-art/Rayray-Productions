import sys,time,numpy as np,onnxruntime as ort,cv2
from PIL import Image
im=np.asarray(Image.open('sheet.webp').convert('RGB'),np.float32)/255
o=ort.SessionOptions();o.intra_op_num_threads=1
s=ort.InferenceSession('dl/esr.onnx',o)
i,n=int(sys.argv[1]),int(sys.argv[2]);H,W=im.shape[:2];B=200;P=12
tl=[(y,x) for y in range(0,H,B) for x in range(0,W,B)]
t0=time.time()
for j,(y,x) in enumerate(tl):
    if j%n!=i:continue
    a,b=max(0,y-P),max(0,x-P);c=im[a:y+B+P,b:x+B+P]
    r=s.run(None,{'in':c.transpose(2,0,1)[None]})[0][0].transpose(1,2,0)
    r=r[(y-a)*4:(y-a+min(B,H-y))*4,(x-b)*4:(x-b+min(B,W-x))*4]
    r=cv2.resize(r,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    np.save(f'tiles/{y}_{x}.npy',(r.clip(0,1)*255).round().astype(np.uint8))
    print(j,round(time.time()-t0),flush=True)
