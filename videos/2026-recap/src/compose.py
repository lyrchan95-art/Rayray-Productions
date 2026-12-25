import json,sys,os,subprocess,numpy as np,cv2
sys.path.insert(0,os.path.dirname(__file__));cv2.setNumThreads(1)
from shots import S
W='/tmp/claude-0/s/887863906040/scratchpad/work/';v,o=sys.argv[1:3];only=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
TL=json.load(open(W+f'tl_{v}.json'));land=o=='l';FPS=24 if land else 30;OW,OH=(1920,1080) if land else (1080,1920)
order=json.load(open(W+'order.json'));cols,rows=(16,5) if land else (8,10);CW,CH=OW/cols,OH/rows
tiles={}
def tile(i,f):
    k=(i,f)
    if k not in tiles:
        im=cv2.imread(W+f'tiles/{order[i][1]}/{f:02d}.jpg')
        if im is None:im=cv2.imread(W+f'tiles/{order[i][1]}/00.jpg')
        
        if order[i][1] in('c86b','112d','9a21','b02e'):im=cv2.GaussianBlur(im,(0,0),15)
        if im.std()<14:
            for j in list(range(39,-1,-1)):
                q=cv2.imread(W+f'tiles/{order[i][1]}/{j:02d}.jpg')
                if q is not None and q.std()>im.std()+8:im=q;break
        h=int(540*CH/CW);y=int((960-h)*.25) if h<960 else 0;tiles[k]=cv2.resize(im[y:y+h],None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA)
    return tiles[k]
nums=[cv2.imread(W+f'ov/num/{i+1}.png',-1) for i in range(80)]
rng=np.random.default_rng(80);WIN=rng.permutation(80)
def wall(t,z,cx,cy,alpha,gap=5,hl=None):
    im=np.full((OH,OW,3),(26,16,22),np.uint8);f=int(t*15)%78;f=f if f<40 else 78-f
    for i in range(80):
        a,s=alpha(i)
        if a<=0:continue
        c,r=i%cols,i//cols;x0=(c*CW-cx)*z+OW/2+gap*z/2;y0=(r*CH-cy)*z+OH/2+gap*z/2;w=(CW-gap)*z;h=(CH-gap)*z
        if s!=1:x0+=w*(1-s)/2;y0+=h*(1-s)/2;w*=s;h*=s
        X0,Y0,X1,Y1=round(x0),round(y0),round(x0+w),round(y0+h)
        if X1<=0 or Y1<=0 or X0>=OW or Y0>=OH or X1-X0<4 or Y1-Y0<4:continue
        T=cv2.resize(tile(i,f),(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA if z<2.6 else cv2.INTER_LINEAR)
        if a<1:T=(T*a).astype(np.uint8)
        nw=max(10,int((X1-X0)*.27));N=cv2.resize(nums[i],(nw,int(nw*nums[i].shape[0]/nums[i].shape[1])),interpolation=cv2.INTER_AREA);n=N.shape[0];A=N[...,3:]/255.*min(1,a);T[:n,:nw]=T[:n,:nw]*(1-A)+N[...,:3]*A
        sx0,sy0=max(0,-X0),max(0,-Y0);ex,ey=min(X1,OW),min(Y1,OH);im[max(0,Y0):ey,max(0,X0):ex]=T[sy0:sy0+ey-max(0,Y0),sx0:sx0+ex-max(0,X0)]
    return im
eo=lambda x:1-(1-min(1,max(0,x)))**3
ss=lambda x:(lambda q:q*q*(3-2*q))(min(1,max(0,x)))
meta={};cache={}
def spikes(d,n):
    p=d+'spike.json'
    if os.path.exists(p):return set(json.load(open(p)))
    a=[cv2.resize(cv2.imread(d+f'{i:04d}.jpg',cv2.IMREAD_REDUCED_GRAYSCALE_8),(48,48),interpolation=cv2.INTER_AREA).astype(float) for i in range(n)]
    s=[i for i in range(1,n-1) if min(abs(a[i]-a[i-1]).mean(),abs(a[i]-a[i+1]).mean())>9 and abs(a[i-1]-a[i+1]).mean()<.4*min(abs(a[i]-a[i-1]).mean(),abs(a[i]-a[i+1]).mean())]
    json.dump(s,open(p,'w'));print('spikes',d[-8:],s,flush=True);return set(s)
bad={}
def clip(f,mode,n):
    k=f'{f}_{mode}';d=W+f'footage/{k}/'
    if k not in meta:meta[k]=len([x for x in os.listdir(d) if x.endswith('jpg')])
    if k not in bad:bad[k]=spikes(d,meta[k])
    n=min(meta[k]-1,max(0,n))
    while n in bad[k]:n-=1
    kk=(k,n)
    if kk not in cache:
        if len(cache)>6:cache.clear()
        cache[kk]=cv2.imread(d+f'{n:04d}.jpg')
    return cache[kk]
def zoom(im,z,fx,fy,w,h):
    H,Wi=im.shape[:2];s=max(w/Wi,h/H)*z;M=np.float32([[s,0,-(Wi*s-w)*fx],[0,s,-(H*s-h)*fy]]);return cv2.warpAffine(im,M,(w,h),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
PH=984;PW=int(PH*9/16);PX=1920-PW-190;PY=48
mask=np.zeros((1080,1920),np.uint8);r=44
for a,b,c,d in((PX+r,PY,PX+PW-r,PY+PH),(PX,PY+r,PX+PW,PY+PH-r)):cv2.rectangle(mask,(a,b),(c,d),255,-1)
for a in((PX+r,PY+r),(PX+PW-r,PY+r),(PX+r,PY+PH-r),(PX+PW-r,PY+PH-r)):cv2.circle(mask,a,r,255,-1,cv2.LINE_AA)
shad=(1-.55*cv2.GaussianBlur(np.roll(mask,22,0),(0,0),34)/255.)[...,None].astype(np.float32);mk=(mask/255.)[...,None].astype(np.float32)
GRADE={'en1':((44,26,52),.42),'en2':((52,34,24),.42),'yue':((40,44,20),.42)}[v]
ends={}
def frame(t):
    sh=[s for s in TL['shots'] if t>=s['t0']-1e-4][-1];n=sh['shot'];lt=t-sh['t0'];D=sh['t1']-sh['t0']
    if n=='wall_in':
        k=ss(lt/3.1);z=2.9+(1-2.9)*k;hx,hy=OW/2/2.9,OH/2/2.9;cx=hx+(OW/2-hx)*k;cy=hy+(OH/2-hy)*k
        cx=max(OW/2/z,min(OW-OW/2/z,cx));cy=max(OH/2/z,min(OH-OH/2/z,cy))
        def al(i):
            b=(t-(i/80)**.8*1.75+.55)/.22;return (min(1,max(0,b)),.7+.3*eo(b)) if b>0 else (0,1)
        return wall(t,z*(1+.02*max(0,lt-3.1)),cx,cy,al)
    if n=='wall_win':
        def al(i):
            b=(t-WIN[i]/80*3.7+.35)/.25;return (.13+.87*min(1,max(0,b)),1)
        return wall(t,1.16-.16*ss(lt/D),OW/2,OH/2,al,gap=9)
    if n=='wall_mid':
        def al(i):
            c,r=i%cols,i//cols;w=np.sin(lt*2.1-(c/cols*2+r/rows*3));return (.86+.14*w,1)
        return wall(t+7,1.0+.13*ss(lt/D),OW/2,OH/2,al)
    if n=='end':
        e=int(t*15)
        if e not in ends:ends.clear();ends[e]=cv2.GaussianBlur(wall(t+3,1.13+.05*eo(lt/3),OW/2,OH/2,lambda i:(.85,1)),(0,0),4)
        return ends[e]
    c=S[v][n];pr=lt/D;punch=.045*(1-eo(lt/.28))
    G=c.get('segs_'+o) or c.get('segs');pan=land and c['l']=='p'
    cn=lambda a,sp:min(c.get('cap',9999),round(a+lt*30*sp))
    if G:
        g=[x for x in G if lt>=x[0]-1e-4][-1];st=lt-g[0];im=clip(g[1],g[2] or o,round(g[3]+st*30*g[4]));zz=g[7]+.03*st+.04*(1-eo(st/.22))
        if not pan:return zoom(im,zz,g[5],g[6],OW,OH)
    if land and c['l']=='p':
        im=im if G else clip(c['f'],'p',cn(c['a'],c['sp']))
        bg=cv2.resize(cv2.GaussianBlur(cv2.resize(im[500:1100],(192,108),interpolation=cv2.INTER_AREA),(0,0),7),(1920,1080),interpolation=cv2.INTER_CUBIC).astype(np.float32)
        g=bg.mean(2,keepdims=True);bg=np.clip(g+(bg-g)*1.5,0,255)*.62;bg=bg*(1-GRADE[1])+np.float32(GRADE[0])*GRADE[1];bg*=shad
        p=zoom(im,zz if G else c['z0']+(c['z1']-c['z0'])*pr+punch,c['fx'],c['fy'],PW,PH);full=np.zeros((1080,1920,3),np.float32);full[PY:PY+PH,PX:PX+PW]=p
        return (bg*(1-mk)+full*mk).clip(0,255).astype(np.uint8)
    if land:im=clip(c['f'],'l',cn(c['la'],c['ls']));return zoom(im,c['l0']+(c['l1']-c['l0'])*pr+punch,c['lx'],c['ly'],OW,OH)
    im=clip(c['f'],'p',cn(c['a'],c['sp']));return zoom(im,c['z0']+(c['z1']-c['z0'])*pr+punch,c['fx'],c['fy'],OW,OH)
oc=[None,None]
def over(im,i,m):
    if oc[0]!=m:
        P=cv2.imread(W+f'ov/{v}_{o}/{m}.png',-1).astype(np.float32);a=P[...,3:]/255.;oc[:]=[m,(P[...,:3]*a,1-a)]
    a,b=oc[1];return (im*b+a).astype(np.uint8)
if only:
    for t in only:cv2.imwrite(W+f'out/chk_{v}_{o}_{t:05.2f}.jpg',over(frame(t),0,round(t*FPS)))
    sys.exit()
mp=json.load(open(W+f'ov/{v}_{o}/map.json'));N=int(TL['total']*FPS)
crf,mx=('21','3600k') if not land else ('20','3700k')
out=W+f'out/rayraycoding-2026-{ {"en1":"1-eighty","en2":"2-time-machine","yue":"3-cantonese"}[v]}-{"16x9" if land else "9x16"}.mp4'
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{OW}x{OH}','-r',str(FPS),'-i','-','-i',W+f'out/{v}.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf',crf,'-maxrate',mx,'-bufsize',str(int(float(mx.strip('kM'))*(2 if 'k' in mx else 2000)))+'k','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',str(TL['total']),'-movflags','+faststart',out],stdin=subprocess.PIPE)
for i in range(N):ff.stdin.write(over(frame(i/FPS),i,mp[i]).tobytes())
ff.stdin.close();ff.wait();print(out,round(os.path.getsize(out)/1e6,1),'MB')
