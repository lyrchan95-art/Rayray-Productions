# Restricted weight reader (no torch, no arbitrary pickle classes) -> ONNX
import zipfile,pickle,io,numpy as np,collections,onnx
from onnx import helper as h,numpy_helper as nh,TensorProto as T
z=zipfile.ZipFile('dl/esr.pth')
class S:pass
def reb(st,off,size,stride,*a):
    n=int(np.prod(size)); return st[off:off+n].reshape(size).copy()
class U(pickle.Unpickler):
    def find_class(s,m,n):
        if n=='_rebuild_tensor_v2':return reb
        if n=='FloatStorage':return S
        if n=='OrderedDict':return collections.OrderedDict
        raise Exception('blocked '+m+n)
    def persistent_load(s,p):return np.frombuffer(z.read('archive/data/'+p[2]),np.float32)
w=U(io.BytesIO(z.read('archive/data.pkl'))).load(); w=w.get('params_ema',w)
N=[];I=[];k=[0]
def t():k[0]+=1;return f't{k[0]}'
def op(ty,i,**a):o=t();N.append(h.make_node(ty,i,[o],**a));return o
def conv(x,n):
    for s in('weight','bias'):I.append(nh.from_array(w[f'{n}.{s}'],f'{n}.{s}'))
    return op('Conv',[x,n+'.weight',n+'.bias'],pads=[1]*4,kernel_shape=[3,3])
lr=lambda x:op('LeakyRelu',[x],alpha=.2)
I+= [nh.from_array(np.float32(.2),'p2'),nh.from_array(np.float32([1,1,2,2]),'sc')]
def res(x,y):return op('Add',[x,op('Mul',[y,'p2'])])
f=conv('in','conv_first');b=f
for r in range(6):
    r0=b
    for d in(1,2,3):
        c=[b]
        for q in range(1,6):
            y=conv(op('Concat',c,axis=1) if len(c)>1 else c[0],f'body.{r}.rdb{d}.conv{q}')
            if q<5:c.append(lr(y))
        b=res(b,y)
    b=res(r0,b)
f=op('Add',[f,conv(b,'conv_body')])
for u in(1,2):f=lr(conv(op('Resize',[f,'','sc'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'),f'conv_up{u}'))
o=conv(lr(conv(f,'conv_hr')),'conv_last')
g=h.make_graph(N,'esr',[h.make_tensor_value_info('in',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info(o,T.FLOAT,None)],I)
m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]);m.ir_version=8;onnx.save(m,'dl/esr.onnx')
