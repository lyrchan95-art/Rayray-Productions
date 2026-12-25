import json,sys,subprocess,numpy as np
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
W='/tmp/claude-0/s/887863906040/scratchpad/work/';SR=48000
v=sys.argv[1];TL=json.load(open(W+f'tl_{v}.json'));T=TL['total'];N=int(T*SR);rng=np.random.default_rng(7)
hz=lambda m:440*2**((m-69)/12)
def tt(d):return np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):return sosfilt(butter(o,[lo,min(hi,SR/2-100)],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
class Bus:
    def __init__(s):s.L=np.zeros(N+SR*4);s.R=np.zeros(N+SR*4)
    def add(s,x,t,g=1,p=0):
        i=int(max(0,t)*SR)
        if i>=N:return
        x=x[:len(s.L)-i];s.L[i:i+len(x)]+=x*g*np.cos((p+1)*np.pi/4)*1.2;s.R[i:i+len(x)]+=x*g*np.sin((p+1)*np.pi/4)*1.2
mus,sfx,dry=Bus(),Bus(),Bus()
# instruments
def marimba(m,d=.7):t=tt(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*6)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*45))*np.minimum(1,t*900)
def ks(m,d=1.2,br=.5,dec=.996):
    f=hz(m);P=int(SR/f);x=np.zeros(int(d*SR));n=rng.uniform(-1,1,P);n=lfilter([br],[1,-(1-br)],n);x[:P]=n
    a=np.zeros(P+2);a[0]=1;a[P]=-dec*.5;a[P+1]=-dec*.5;y=lfilter([1],a,x);return y/(np.abs(y).max()+1e-9)
def box(m,d=2):t=tt(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*2.4)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*7)+.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*14))*np.minimum(1,t*1200)
def ep(m,d=1.5):t=tt(d);f=hz(m);return np.sin(2*np.pi*f*t+1.6*np.exp(-t*4)*np.sin(2*np.pi*f*t)+.25*np.exp(-t*18)*np.sin(2*np.pi*f*14*t))*np.exp(-t*2)*np.minimum(1,t*300)*np.minimum(1,(d-t)*20)
def pad(ms,d,cut=900):
    t=tt(d);y=0
    for m in ms:
        for k in(-.08,.07):
            f=hz(m+k);ph=2*np.pi*f*t+.4*np.sin(2*np.pi*.23*t+m)
            y=y+sum(np.sin(ph*h)/h for h in range(1,7))
    return lp(y/len(ms),cut)*np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5)*.4
def bass(m,d):t=tt(d);f=hz(m);return np.tanh(1.8*np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))*np.minimum(1,t*200)*np.minimum(1,(d-t)*40)*np.exp(-t*1.2)
def kick():t=tt(.32);return np.sin(2*np.pi*(48*t+ 95/28*(1-np.exp(-28*t))))*np.exp(-t*9)
def clap():t=tt(.22);n=bp(rng.normal(size=len(t)),900,4500);e=sum((t>o)*np.exp(-(t-o).clip(0)*(90 if o<.02 else 24)) for o in(0,.011,.022));return n*e*.45
def shk(g=.05):t=tt(g*1.6);return hp(rng.normal(size=len(t)),6500)*np.exp(-t/g*2.2)*.3
def noise(d,lo,hi,a=.4,r=.4):t=tt(d);return bp(rng.normal(size=len(t)),lo,hi)*np.minimum(1,t/(a*d))*np.minimum(1,(d-t)/(r*d))
# sfx
def whoosh(d=.45):
    t=tt(d);x=rng.normal(size=len(t));y=np.zeros(len(t));B=8;L=len(t)//B
    for i in range(B):
        f=500*2**(3*np.sin(np.pi*(i+.5)/B));y+=bp(x,f*.7,f*1.4)*np.exp(-((t-(i+.5)*d/B)/(d/B*.9))**2)
    return y*np.sin(np.pi*t/d)*.8
def pop(f=420):t=tt(.12);return np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*38)*np.minimum(1,t*2000)
def tick(f=2600):t=tt(.05);return (np.sin(2*np.pi*f*t)*.6+rng.normal(size=len(t))*.4)*np.exp(-t*150)
def beep(f,d=.09):t=tt(d);return np.sign(np.sin(2*np.pi*f*t))*.25*np.minimum(1,(d-t)*80)
def jump():t=tt(.2);return np.sign(np.sin(2*np.pi*(260*t+1400*t*t)))*.18*np.exp(-t*9)
def bell(f,d=2.5,b=1):t=tt(d);return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k*b) for r,a,k in((.5,.5,1),(1,1,1.4),(1.19,.5,2),(1.5,.35,2.4),(2,.5,3),(2.74,.3,5),(3.8,.2,8)))*.4*np.minimum(1,t*1500)
def shutter():t=tt(.2);n=rng.normal(size=len(t));return bp(n,1500,7000)*(np.exp(-t*160)+(t>.075)*np.exp(-(t-.075).clip(0)*120)*.8)
def thud():t=tt(.4);return np.sin(2*np.pi*(70*t-30*t*t))*np.exp(-t*11)
def bubble(k=9,d=1.6):
    o=np.zeros(int(d*SR)+9000)
    for _ in range(k):
        i=rng.integers(0,int(d*SR));t=tt(.1);f=rng.uniform(300,900);o[i:i+len(t)]+=np.sin(2*np.pi*(f*t+f*2.5*t*t))*np.exp(-t*30)*rng.uniform(.3,1)*.5
    return o
def buzz(d=1.5):t=tt(d);f=185+18*np.sin(2*np.pi*1.7*t);ph=2*np.pi*np.cumsum(f)/SR;return lp(sum(np.sin(ph*h)/h for h in range(1,9)),1500)*np.sin(np.pi*t/d)**.7*.22
def rise(d=1.2):t=tt(d);x=rng.normal(size=len(t));return hp(x,2500)*(t/d)**2.5*.4
def hum(d,f=62):t=tt(d);return lp(sum(np.sin(2*np.pi*f*h*t*(1+.02*t))/h for h in range(1,12))+rng.normal(size=len(t))*.5,420)*np.minimum(1,t/.2)*np.minimum(1,(d-t)/.3)*.35
S={}
for s in TL['shots']:S.setdefault(s['shot'],s)
cuts=[s['t0'] for s in TL['shots']]
end=S['end']['t0'];mid=S['wall_mid']['t0'];g=TL['grid']
if v=='en1':
    bt=g;bar=4*bt
    prog=[(60,64,67,71),(57,60,64,67),(65,69,72,76),(67,71,74,77)];root=[36,33,29,31]
    feel=(S['247b']['t0'],S['9eb6']['t0'])
    pat=[(0,0),(.5,1),(1,2),(1.5,1),(2.25,3),(2.75,2),(3.5,1)]
    for b in range(int(T/bar)+1):
        t0=b*bar;ch=prog[b%4];soft=feel[0]<=t0+.01<feel[1];br=end-bt*2.2
        for o,i in pat:
            t=t0+o*bt
            if br<t<end-.01 or t>T-1.3:continue
            (mus.add(ep(ch[i]+12,1.2),t,.16,.2) if soft else mus.add(marimba(ch[i]+12),t,.26,(-1)**i*.35))
        if not(br<t0<end-.01):mus.add(pad(ch,bar+.4,700 if soft else 1100),t0,.16 if soft else .09)
        for q in range(8):
            t=t0+q*bt/2
            if br<t<end-.01 or t>T-1.3:continue
            if t>=bt*4 or q%2==0:dry.add(shk(.03 if q%2 else .05),t,.18 if not soft else .1,.3)
            if not soft and q in(0,3,4,6):mus.add(bass(root[b%4]+(12 if q==3 else 0),bt*.55),t,.3)
            if soft and q==0:mus.add(bass(root[b%4],bt*2.5),t,.26)
            if q in(0,4) and not soft:dry.add(kick(),t,.55)
            if q in(2,6) and t>2 and not soft:dry.add(clap(),t,.34,.05)
    # shop-bell, phone beeps, jumps...
    for i in range(26):sfx.add(pop(300+i*22),.05+i*.085,.16,(i%5-2)/3)
    s=S['1a0a']['t0'];sfx.add(bell(1318,1.2,2),s+.05,.18);sfx.add(bell(1760,1.2,2),s+.17,.16);[sfx.add(pop(520),s+o,.35) for o in(1.3,2.5)]
    s=S['b9a7']['t0'];[sfx.add(beep(f),s+.1+i*.1,.5) for i,f in enumerate((988,1318,988,1568,1318))];[sfx.add(jump(),s+o,.5) for o in(1.55,2.1,2.7)]
    s=S['51fe']['t0'];sfx.add(noise(3,200,900),s,.35);[sfx.add(jump(),s+o,.5) for o in(.35,1.05,1.75,2.45)];sfx.add(thud(),s+2.6,.4)
    s=S['eb63']['t0'];[sfx.add(pop(380+60*i),s+.35+i*.48,.45,(-1)**i*.3) for i in range(5)]
    sfx.add(buzz(2.2),S['fd97']['t0']+.1,.45,-.3)
    s=S['7ccd']['t0'];[sfx.add(thud(),s+o,.32) for o in(.1,.4,1.1,1.4,2.1)]
    s=S['f875']['t0'];[sfx.add(tick(1800),s+i*.5,.3) for i in range(7)]
    s=S['9eb6']['t0'];[sfx.add(tick(2300+i*200),s+2.55+i*.24,.32,(i%3-1)/2) for i in range(9)]
    s=S['f473']['t0'];sfx.add(bubble(16,2.6),s,.42);sfx.add(noise(3,80,350),s,.5)
    s=S['8883']['t0'];sfx.add(shutter(),s+.1,.8);sfx.add(shutter(),s+3.2,.7)
    sfx.add(hum(2),S['1040']['t0'],.4);sfx.add(pop(600),S['f8e6']['t0']+.6,.45);[sfx.add(bell(f,2,1.5),S['f4ba']['t0']+i*.16,.12,i/3-.5) for i,f in enumerate((1047,1319,1568,2093))]
elif v=='en2':
    bt=g*2;bar=4*bt  # 80bpm
    prog=[(57,60,64,69),(53,57,60,65),(55,59,62,67),(52,55,59,64)];prog2=[(53,57,60,64),(55,59,62,67),(57,60,64,69),(55,60,64,67)]
    odd=(S['b1fa']['t0'],S['d68c']['t0'])
    for b in range(int(T/bar)+1):
        t0=b*bar;P=prog2 if t0>=odd[1]-.01 else prog;ch=P[b%4];br=end-bt*1.2
        arp=[0,2,1,3,2,1,3,2]
        for i,k in enumerate(arp):
            t=t0+i*bt/2
            if br<t<end-.01 or t>T-1.3:continue
            if t0<S['dc08']['t0']-.5 and i%2:continue
            mus.add(box(ch[k]+12+(12 if i==3 else 0),2),t,.15,(i%3-1)*.4)
        if not(br<t0<end-.01) and t0<T-1:mus.add(pad([c-12 for c in ch]+[ch[2]],bar+.6,650),t0,.24);mus.add(bass(ch[0]-24,bar*.9),t0,.2)
        if odd[1]>t0>=S['dc08']['t0']-.5 or t0>S['9d75']['t0']-.5:
            for q in(0,2):
                t=t0+q*bt
                if not(br<t<end-.01 or t>T-1.3):dry.add(kick(),t,.3)
            for q in range(8):
                t=t0+q*bt/2
                if t<br:dry.add(shk(.04),t,.08+.05*(q%2),.4)
    t=0;i=0
    while t<end-1:   # the clock: steady, then wrong
        if t<S['dc08']['t0'] or odd[0]<=t<odd[1]:sfx.add(tick(2500 if i%2 else 1900),t,.42,(-1)**i*.25)
        t+=bt/2 if not odd[0]<=t<odd[1] else bt/2*(1.35 if i%3 else .6);i+=1
    for s in ('dc08','6dab','afd2','6bfc','0008'):sfx.add(bell(392,3),S[s]['t0'],.24)
    s=S['3f04b']['t0'];[sfx.add(bell(196,3.5),s+o,.4) for o in(.05,1.35)]
    s=S['dc08']['t0'];sfx.add(noise(5,150,600),s,.3);sfx.add(bell(98,4,.8),s+2.2,.3)
    s=S['6dab']['t0'];[sfx.add(noise(.12,2500,7000),s+1.4+i*.17+rng.uniform(0,.05),.22) for i in range(14)]
    s=S['afd2']['t0'];sfx.add(bell(1175,1.5,2),s+2.2,.18);sfx.add(bell(1175,1.5,2),s+2.45,.18)
    s=S['6bfc']['t0'];sfx.add(shutter(),s+1.45,.8);[sfx.add(tick(1500),s+3.1+i*.06,.3) for i in range(9)]
    s=S['0008']['t0'];[sfx.add(beep(f,.07),s+.3+i*.08,.35) for i,f in enumerate((1318,1568,2093,2637))];sfx.add(shutter(),s+3.4,.6)
    s=S['d68c']['t0'];sfx.add(noise(5.6,2800,6500),s,.05);sfx.add(pop(300),s+1.9,.35)
    sfx.add(noise(3.7,400,1500),S['3689']['t0'],.12);[sfx.add(bell(f,2,2),S['3689']['t0']+i*.3,.08) for i,f in enumerate((2093,2637,3136,2349))]
    [sfx.add(whoosh(.5),S['9d75']['t0']+o,.35) for o in(.9,1.8,2.7)]
else:
    bt=g*2;bar=4*bt # 96bpm
    prog=[(62,66,69,73),(59,62,66,69),(55,59,62,66),(57,61,64,67)];root=[38,35,31,33]
    lead=[(0,74),(.75,76),(1.5,78),(2,81),(3,78),(3.5,76)],[(0,74),(1,71),(1.5,74),(2.5,69),(3.5,71)],[(0,74),(.75,71),(1.5,74),(2,78),(3,76)],[(0,73),(1,76),(2,69),(2.75,71),(3.5,73)]
    calm=(S['3689']['t0'],S['d98e']['t0'])
    for b in range(int(T/bar)+1):
        t0=b*bar;ch=prog[b%4];br=end-bt*1.6
        for i,(o,m) in enumerate(lead[b%4]):
            t=t0+o*bt
            if br<t<end-.01 or t>T-1.3:continue
            mus.add(ks(m,1.4,.45),t,.17,(-1)**i*.3)
        for o in(0,1.5,2.5):
            t=t0+o*bt
            if br<t<end-.01 or t>T-1.3:continue
            for c in ch:mus.add(ep(c,bt*1.3),t,.06,(c%3-1)*.3)
        for q in range(16):
            t=t0+q*bt/4+(.018 if q%2 else 0)
            if br<t<end-.01 or t>T-1.3:continue
            ca=calm[0]<=t<calm[1]
            if q%2==0:dry.add(shk(.045 if q%4 else .03),t,.13 if not ca else .06,.3)
            if q in(0,7,10) and not ca:dry.add(kick(),t,.5)
            if q in(4,12) and t>1:dry.add(clap(),t,.3 if not ca else .1)
            if q in(0,6,10):mus.add(bass(root[b%4],bt*.9),t,.27)
    for i in range(22):sfx.add(tick(1200+(i*377)%1700),.1+i*.13,.2,((i*7)%5-2)/3)
    s=S['1040']['t0'];sfx.add(hum(3.5),s,.5);[sfx.add(beep(f,.16),s+.15+i*.2,.28) for i,f in enumerate((440,440))]
    s=S['1598']['t0'];[sfx.add(bell(1245,1.4,2),s+o,.24) for o in(.08,.34)];sfx.add(pop(500),s+2.1,.4)
    s=S['3689']['t0'];sfx.add(noise(4.3,400,1500),s,.13);[sfx.add(bell(f,2,2),s+i*.35,.09) for i,f in enumerate((2093,2637,3136,2349,2794))]
    s=S['8240']['t0'];[sfx.add(bell(f,1.6,2.5),s+1.75+i*.12,.17) for i,f in enumerate((2637,2349,2637))];sfx.add(whoosh(.6),s+3.0,.4)
    s=S['d98e']['t0'];[sfx.add(tick(1700+rng.uniform(-300,300)),s+.95+i*.165,.3) for i in range(12)];sfx.add(bell(1568,1.2,2),s+3.7,.15)
    s=S['d4f4']['t0'];[sfx.add(pop(430+i*70),s+.6+i*1.1,.42) for i in range(3)]
    s=S['ea44']['t0'];sfx.add(pop(650),s+1.0,.4)
    [sfx.add(jump(),S['51fe']['t0']+o,.45) for o in(.3,1.0)];sfx.add(pop(600),S['f8e6']['t0']+.6,.45);[sfx.add(bell(f,2,1.5),S['f4ba']['t0']+i*.16,.12) for i,f in enumerate((1175,1480,1760,2349))]
for c in cuts[1:]:sfx.add(whoosh(.36),c-.2,.17)
sfx.add(whoosh(.9),mid-.45,.4);sfx.add(rise(1.0),end-1.25,.0)
sfx.add(thud(),end+.02,.6);[sfx.add(bell(f,3.5),end+.02+i*.05,.13,(i-1)*.4) for i,f in enumerate((523,784,1047))]
fc={'en1':(48,60,64,67,72),'en2':(45,57,60,64,69),'yue':(50,62,66,69,74)}[v]
mus.add(pad(fc,T-end-.1,800),end,.2)
for i,m in enumerate(fc):mus.add((marimba if v=='en1' else box if v=='en2' else ks)(m+(12 if i else 0),2.2),T-1.25+i*.045,.24,(i-2)*.25)
sfx.add(thud(),T-1.25,.4)
def rev(L,R,d=1.8,g=.22):
    t=tt(d);o=[]
    for x in(L,R):
        ir=lp(hp(rng.normal(size=len(t))*np.exp(-t*3.6/d*1.6),250),5000);ir/=np.sqrt((ir**2).sum());o.append(x+g*fftconvolve(x,ir)[:len(x)])
    return np.array(o)
M=rev(mus.L,mus.R,2.4 if v=='en2' else 1.4,.3 if v=='en2' else .16);X=rev(sfx.L,sfx.R,1.6,.2);D=np.array([dry.L,dry.R])
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',W+f'vo/{["en1a","en2a","yuea"][["en1","en2","yue"].index(v)]}.mp3','-ar','48000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
raw=hp(raw,75);vo=np.zeros(M.shape[1])
L=TL['lines']
for i,l in enumerate(L):
    a=max(0,l['src'][0]-.07 if i==0 else max(l['src'][0]-.09,(L[i-1]['src'][1]+l['src'][0])/2-.02));b=(l['src'][1]+.35) if i==len(L)-1 else min(l['src'][1]+.35,L[i+1]['src'][0]-.05)
    x=raw[int(a*SR):int(b*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f*3:]*=np.linspace(1,0,f*3)
    p=int((l['at']-(l['src'][0]-a))*SR);
    if p<0:x=x[-p:];p=0
    vo[p:p+len(x)]+=x
sp=np.abs(vo)>.012;vr=np.sqrt((vo[sp]**2).mean());vo*=.14/vr
vo=np.tanh(vo*1.5)/1.5*1.1
env=lp((np.abs(vo)>.01).astype(float),3).clip(0,1);duck=1-.5*env
mx=.85*(M*.95+D*.8)*duck+X*.85*(1-.3*env)
def room(x):return x
o=mx*.62+vo*1.25;o=o[:,:N];f=int(.6*SR);o[:,-f:]*=np.linspace(1,0,f);o=np.tanh(o*1.1);o*=.9/np.abs(o).max()
pc=(o.T*32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i','-',W+f'out/{v}_raw.wav'],input=pc)
subprocess.run(['ffmpeg','-v','error','-y','-i',W+f'out/{v}_raw.wav','-af','loudnorm=I=-14:TP=-1.2:LRA=9:linear=false,volume='+str({'en1':1.0,'en2':.6,'yue':0}[v])+'dB,alimiter=limit=.8:level=0:attack=2','-ar','48000',W+f'out/{v}.wav'])
vv=20*np.log10(np.sqrt((vo[:N][env[:N]>.6]**2).mean())*1.25);mm=20*np.log10(np.sqrt((mx[0,:N][env[:N]>.6]**2).mean())*.62);print(v,'voice vs bed dB',round(vv-mm,1))
