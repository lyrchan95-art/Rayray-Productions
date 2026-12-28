/* ---------- the running hotel. No drawing in here, so test/play.js can run it without a screen ---------- */
let S,H,E,L0,built={},t=0,guests=[],queue=[],crowd=[],staff=[],rooms=[],piles=[],floats=[],wants=[],jobs=[],pests=[],stars=[],walls=[],anim=null,demo=true,titleOn=true,tour=null,paused=false,openT=-1,goal=null,pads=[],ev=null,evWait=0,spawnT=2,deskP=0,pestT=40,starT=0,memoT=70,memoOn=null,memoAge=0,liftIn=false,stepT=0,leverT=0,dirtyMap=false,soft=false,tgt=null,hint='';
const P={x:0,z:20,y:0,a:PI,mv:0,vx:0,vz:0,boss:1,carry:[],pick:0};
const K=()=>E.m,round5=v=>max(1,Math.round(v)),cnt=k=>H.cnt[k]||0,bump=(k,n=1)=>H.cnt[k]=cnt(k)+n;
const PADN=['hall','s','am','st'],padOf=id=>L0.pads.find(p=>p[0]==id);
const COSTK=[[1,1.25,1.6,2.1,2.9,3.6],[1,1.25,1.9,2.9,3.8,4.7],[1,1.25,1.6,1.9,2.3,2.6],[1,1.25,1.6,2,2.4,2.9]];
const cost=p=>Math.round(p[3]*COSTK[S.era][p[4]]/5)*5*K();
const suiteAt=i=>{const[x,z,a]=L0.suites[i];return{i,x,z,a,dx:sin(a),dz:cos(a)}};
const loc=(r,lx,lz)=>[r.x+cos(r.a)*lx+sin(r.a)*lz,r.z-sin(r.a)*lx+cos(r.a)*lz];
const padXZ=p=>p[5]!=null?[p[5],p[6]]:loc(suiteAt(+p[0].slice(1)),0,5.4);
const say=(x,z,s,c='#fff5e1',h=2.8)=>{if(floats.length<24)floats.push({x,y:(hgt(x,z)??0)+h,z,s,c,t:0})};

/* ---------- ground height and walking ---------- */
const zoneOn=z=>z.p?built[z.p]:z.i!=null?built['s'+z.i]:true,sunk=i=>S.era==3&&H.ga['l'+i]!=null&&H.ga['l'+i]<=0;
function zoneAt(x,z){const Z=L0.zones;for(let i=Z.length;i--;){const q=Z[i];if(!zoneOn(q))continue;if(q.b){const b=q.b;if(x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3])return q}else if(q.c){if(hypot(x-q.c[0],z-q.c[1])<=q.c[2])return q}else{const s=q.s,ux=s[2]-s[0],uz=s[3]-s[1],l=hypot(ux,uz),k=((x-s[0])*ux+(z-s[1])*uz)/l,d=abs((x-s[0])*uz-(z-s[1])*ux)/l;if(k>=-.3&&k<=l+.3&&d<=s[4]/2){q.k=clamp(k/l,0,1);return q}}}return null}
function hgt(x,z){const q=zoneAt(x,z);if(!q)return null;let y=q.y;if(q.y1!=null)y=q.b?mix(q.y,q.y1,clamp((z-q.b[1])/(q.b[3]-q.b[1]),0,1)):mix(q.y,q.y1,q.k);if(q.i!=null&&sunk(q.i))y-=q.c?1.5:1.5*(q.k||0);return y}
const GN=240,cell=(x,z)=>clamp(Math.round((z+60)*2),0,GN-1)*GN+clamp(Math.round((x+60)*2),0,GN-1),cx=i=>(i%GN)/2-60,cz=i=>floor(i/GN)/2-60;
let grid=new Float32Array(GN*GN),fields=new Map;
function navBuild(){fields.clear();const b=L0.bound;for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=i/2-60,z=j/2-60;let h=x<b[0]||x>b[2]||z<b[1]||z>b[3]?null:hgt(x,z);grid[j*GN+i]=h==null?NaN:h}
 const g0=grid.slice();for(let i=GN;i<GN*GN-GN;i++){const h=g0[i];if(h==h)for(const m of[1,-1,GN,-GN]){const o=g0[i+m];if(o!=o||abs(o-h)>.56){grid[i]=NaN;break}}} // keep a step away from every edge
 for(const w of walls){const x0=Math.ceil((w[0]-.36+60)*2),x1=floor((w[2]+.36+60)*2),z0=Math.ceil((w[1]-.36+60)*2),z1=floor((w[3]+.36+60)*2);for(let j=max(0,z0);j<=min(GN-1,z1);j++)for(let i=max(0,x0);i<=min(GN-1,x1);i++)grid[j*GN+i]=NaN}}
const free1=c=>grid[c]==grid[c];
function nearCell(x,z){let c=cell(x,z);if(free1(c))return c;let b=c,bd=1e9;for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const m=c+dz*GN+dx;if(m>=0&&m<GN*GN&&free1(m)){const d=dx*dx+dz*dz;if(d<bd){bd=d;b=m}}}return b}
const Q=new Int32Array(GN*GN);
function field(c){let f=fields.get(c);if(f)return f;if(fields.size>90)fields.delete(fields.keys().next().value);f=new Uint16Array(GN*GN).fill(65535);let h=0,n=0;f[c]=0;Q[n++]=c;while(h<n){const a=Q[h++],d=f[a]+1,y=grid[a];for(let k=0;k<4;k++){const m=a+(k==0?1:k==1?-1:k==2?GN:-GN);if(m<0||m>=GN*GN||f[m]!=65535)continue;const g=grid[m];if(g!=g||abs(g-y)>.56)continue;f[m]=d;Q[n++]=m}}fields.set(c,f);return f}
const clear=(ax,az,bx,bz)=>{const n=Math.ceil(hypot(bx-ax,bz-az)/.25);let y=grid[cell(ax,az)];for(let i=1;i<=n;i++){const g=grid[cell(mix(ax,bx,i/n),mix(az,bz,i/n))];if(g!=g||abs(g-y)>.56)return false;y=g}return true};
function route(ax,az,bx,bz){const e=nearCell(bx,bz),f=field(e);let c=nearCell(ax,az);if(f[c]==65535)return null;if(clear(ax,az,bx,bz))return[[bx,bz]];const p=[];while(f[c]>0){let b=c;for(const m of[c+1,c-1,c+GN,c-GN])if(f[m]<f[b])b=m;if(b==c)break;c=b;p.push(c)}
 const out=[];let x=ax,z=az,i=0;while(i<p.length){let j=i;while(j+5<p.length&&clear(x,z,cx(p[j+5]),cz(p[j+5])))j+=5;if(j+5>=p.length&&clear(x,z,cx(p[p.length-1]),cz(p[p.length-1])))j=p.length-1;x=cx(p[j]);z=cz(p[j]);out.push([x,z]);i=j+1}
 if(free1(cell(bx,bz)))out.push([bx,bz]);return out.length?out:[[bx,bz]]}
const walkTo=(o,x,z)=>{o.path=route(o.x,o.z,x,z)||[[x,z]];return o};
const turn=(o,a,k)=>{let d=(a-o.a+PI)%TAU;if(d<0)d+=TAU;o.a+=(d-PI)*min(1,k)};
const go=(o,dt,sp)=>{const p=o.path&&o.path[0];if(!p){o.mv=mix(o.mv,0,min(1,dt*10));return true}const dx=p[0]-o.x,dz=p[1]-o.z,d=hypot(dx,dz),s=sp*dt;if(d>.01)turn(o,atan2(dx,dz),dt*10);o.mv=mix(o.mv,1,min(1,dt*8));if(d<=s){o.x=p[0];o.z=p[1];o.path.shift()}else{o.x+=dx/d*s;o.z+=dz/d*s}return!o.path.length};

/* ---------- what is where ---------- */
const stations=()=>L0.st.filter(s=>!s.p||built[s.p]);
const gauges=()=>S.era==3?rooms.map(r=>{const q=loc(r,2.6,5);return{id:'l'+r.i,n:padOf('s'+r.i)[2]+' lamp',x:q[0],z:q[1],ty:'star',use:built.lamp?.5:.72,add:36,r}}):(L0.ga||[]).map((g,i)=>({id:i,...g})).filter(g=>built[g.p]);
let GA=[],ST=[];
const amen=k=>Object.entries(L0.am).filter(([id,a])=>a.k==k&&built[id]).map(([id,a])=>({id,...a}));
const kindOf=ty=>ty=='bag'||ty=='wood'||ty=='water'||ty=='star'||ty=='drink'?ty:ty.split(' ')[1];
/* how forgiving the hotel is: early chapters leave plenty of time */
const ease=()=>[1.9,1.9,1.6,1.4,1.25,1.15,1.15][H.ch];
const HAND=[['bag'],['wood'],['water'],['star','bag']],EVT=[['bag','drink','drink','drink','drink'],['wood','wood','wood','wood','wood'],['water','water','water','water','water'],['star','star','star','star','star']];
function wallsBuild(){walls=[];const w=(x,z,a,d)=>walls.push([x-a/2,z-d/2,x+a/2,z+d/2]);
 if(built.hall){w(...L0.counter);if(S.era==0){w(-10,-9.6,.4,5);w(10,-9.6,.4,5);w(0,-12.3,20,.4)}if(S.era==1){w(-10,3,.3,7);w(10,3,.3,7);w(-7,6.9,6,.3);w(7,6.9,6,.3)}if(S.era==2)for(const s of[-1,1]){w(s*14,0,.6,15);w(s*10,8,7.4,.6);for(const z of[5,1.4])w(s*5,z,1.3,1.3)}if(S.era==3)for(let i=0;i<8;i++){const a=i/8*TAU+.39;if(abs(sin(a))<.5&&cos(a)>0)continue;w(sin(a)*8.6,cos(a)*8.6,.7,.7)}}
 for(const b of L0.water||[])walls.push(b);if(S.era==1){walls.push([-8.4,-20,-2,-10.6]);if(built.stage)w(18,14,6,.8)}
 for(const r of rooms){const q=(lx,lz,a,d)=>{const[x,z]=loc(r,lx,lz);const s=abs(sin(r.a))>.7;w(x,z,s?d:a,s?a:d)};if(S.era==3){const[x,z]=loc(r,0,-2.6);w(x,z,3,3);continue}q(-3.5,0,.3,8);q(3.5,0,.3,8);q(0,-4,7,.4);q(-2.4,4,2.2,.3);q(2.4,4,2.2,.3);q(0,-2.2,2.9,3.2)}
 if(S.era==0){if(built.bar)w(-15.2,-12.5,6,.8);if(built.pool)w(18,22,13,7);if(built.eat)for(const s of L0.am.eat.seats)w(s[0]+1,s[1],1,1);if(built.bar)for(const s of L0.am.bar.seats)w(s[0]+1,s[1],.8,.8)}
 if(S.era==2){if(built.garden)w(0,-11.2,3,2);if(built.lib)for(const s of L0.am.lib.seats)w(s[0],s[1]-1.3,1.8,.8);if(built.eat)w(23,17,2,5)}
 if(S.era==1&&built.eat)for(const s of L0.am.eat.seats)w(s[0]+.1,s[1]-1.2,1.4,.8);if(S.era==3&&built.eat)w(31,-2,1.6,1.6);if(S.era==3&&built.obs)w(0,-32.4,2.4,2.4)}
function sync(){for(let i=0;i<8;i++)if(built['s'+i]&&!rooms.some(r=>r.i==i)){const r=suiteAt(i);r.g=null;r.dirty=0;r.bed=loc(r,0,S.era==3?-.4:.1);r.door=loc(r,0,5.4);r.lie=loc(r,0,-2.6);r.till=loc(r,2.2,2.4);r.f=H.f[i]||(H.f[i]=[0,0,0,0]);rooms.push(r);if(S.era==3)H.ga['l'+i]??=70}
 GA=gauges();ST=stations();for(const g of GA)H.ga[g.id]??=75;wallsBuild();navBuild();
 for(const j of['bell','desk','maid','hand','serve','maid2']){const c=H.crew[j];if(!c||staff.some(s=>s.job==j))continue;const [n,tr]=CREW[S.era][j][c.i],d=j=='desk'?deskSpot():[L0.rest[0]+2.2,L0.rest[1]+1];staff.push({job:j,n,tr,T:TRAIT[tr],c2:C.ink,x:d[0],z:d[1],a:0,mv:0,path:[],e:c.e??100,ph:j.length,st:'',k:1,h:1,sk:C.skin[(n.length)%4]})}}
const deskSpot=()=>S.era==2?[0,-5.3]:L0.desk[0];
const price=()=>round5(30*K()*[.75,1,1.4][S.rate]*(1+.045*Object.keys(built).length)*(1+.012*fcount()));
const fcount=()=>Object.values(H.f).reduce((a,f)=>a+f.filter(Boolean).length,0),full=()=>rooms.filter(r=>r.f.every(Boolean)).length;
const beauty=()=>{let s=0;H.decor.forEach((d,i)=>{const same=H.decor.some((o,j)=>j<i&&o.t==d.t&&hypot(o.x-d.x,o.z-d.z)<5);s+=DECO[S.era][d.t][2]*(same?.4:1)});return min(14,sqrt(s)*2)};
/* every change of rating keeps its reason, for the panel behind the stars. It climbs faster than it falls and stops falling at 2 */
let whyR=[];
const rate=(d,why)=>{if(ev&&d<0)return;const a=H.rating;H.rating=clamp(a+d,min(a,2),5);if(why){whyR.unshift([why,H.rating-a]);whyR.length=min(whyR.length,6)}};
const pay=(x,z,v,h)=>{let p=piles.find(p=>p.x==x&&p.z==z);if(p)p.v+=v;else piles.push({x,z,v});H.earned+=v;S.total+=v};
const mood=(g,d,why)=>{g.m=clamp(g.m+d,0,100);if(why){g.why=why;if(abs(d)>=5)say(g.x,g.z,why,d>0?'#c9f5b4':'#ffb3a1')}};
const passive=()=>S.h.reduce((a,h,i)=>a+(i!=S.era&&h.done?ERAS[i].m*1.6:0),0);

/* ---------- guests ---------- */
function mkGuest(x,z,kind){const fs=FOLK[S.era].filter(f=>(f.from||1)<=max(1,H.ch));let r=random()*fs.reduce((a,f)=>a+f.w,0),F=fs[0];for(const f of fs){r-=f.w;if(r<=0){F=f;break}}if(kind)F=kind;return{F,x,z,a:PI,mv:0,ph:R(0,9),c:E.cl[F.hue],c2:pick(E.cl),bc:pick(E.cl),sk:pick(C.skin),hat:E.hat,h:R(.92,1.08),bag:F.bags?1:0,vip:F.tip>=1.8,st:'queue',path:[],pat:1,m:54-S.era*1.5,nz:0,plan:[]}}
const interval=()=>{const n=max(1,rooms.filter(r=>!sunk(r.i)).length);return clamp(74/n*mix(1.3,.72,(H.rating-1)/4)*[.82,1,1.25][S.rate],5.2,24)*R(.8,1.2)};
const qpos=i=>[L0.q[0]+i*L0.q[2],L0.q[1]+i*L0.q[3]];
const bank=r=>r.x<0?'Rome':'Egypt';
function assign(side,player){const f=queue[0],ok=rooms.filter(r=>!r.g&&!r.dirty&&!sunk(r.i));if(!f||!ok.length)return null;if(S.era!=2)return ok[0];if(side!=null)return ok.find(r=>side==0?r.x<0:r.x>0)||null;if(built.rules&&f.F.f)return ok.find(r=>bank(r)==f.F.f)||(f.pat<.45?ok[0]:null);return ok[0]}
function checkin(r,me){const f=queue.shift();r.g=f;f.r=r;f.st='toroom';mood(f,mix(-4,9,f.pat)+(me?3:0));const s=staff.find(s=>s.job=='desk');if(!me&&s&&s.T.mood)mood(f,s.T.mood);const v=price()*(f.vip?1.3:1);pay(...L0.till,round5(v));say(f.x,f.z,'+'+money(v),'#ffe08a');snd.bell();
 if(S.era==2&&f.F.f){if(bank(r)==f.F.f)bump('peace');else f.wrong=8}
 walkTo(f,...r.bed);if(f.bag&&ST.some(s=>s.ty=='bag')){f.need=f.F.bags;f.bag=0;for(let i=0;i<f.F.bags;i++)want('bag',...r.door,f)}else f.bag=0}
const want=(ty,x,z,g,o={})=>{const w={ty,x,z,g,t:0,by:null,...o};wants.push(w);return w};
function leave(g,why){if(g.r){g.r.g=null;g.r=null}if(g.seat){g.seat.a.taken[g.seat.i]=null;g.seat=null}g.st='out';g.lie=0;wants=wants.filter(w=>w.g!=g);const e=L0.spawn;walkTo(g,e[0]+R(-3,3)*(S.era==3?.5:2),e[1])}
const taken={};
function guestStep(g,dt){const F=g.F,q=F.pat*ease();
 if(S.era==2&&built.garden&&H.ga[2]<8&&g.st!='sleep'&&g.st!='rest'){g.m=max(0,g.m-dt*.7);g.hot=1}else g.hot=0;
 if(g.wrong&&(g.st=='rest'||g.st=='sleep')&&(g.wrong-=dt)<=0){g.wrong=0;if(rooms.some(r=>r.g&&r.g!=g&&r.g.F.f&&r.g.F.f!=F.f&&bank(r)==bank(g.r))){const r=g.r;job('Calm quarrel',...loc(r,0,7),1.4,26,()=>{mood(g,6,'Peace')},()=>{for(const o of guests)if(o.r&&bank(o.r)==bank(r))mood(o,-12);say(r.x,r.z,'They are shouting','#ffb3a1')})}}
 if(g.st=='toroom'){if(go(g,dt,4.6*(F.sp||1))){g.st='rest';g.w=6;const r=g.r,n=r.f.filter(Boolean).length,lv=r.f.filter(v=>v==F.love+1).length;mood(g,n*3.4*(F.room&&n>2?1.3:1)+lv*2.6-(n==0?5*(F.room||1):0)+beauty()+(r.shine||0));g.why=n==0?'The room is bare':lv>=2?'Loves this room':n<3?'A little empty':'Nice room';if(n==0||lv>=2)say(g.x,g.z,g.why,n?'#c9f5b4':'#ffb3a1');
   const A=['eat','soak','fun','cult'];g.plan=F.wish.slice(0,H.ch>=3?3:H.ch>=2?2:1).filter(k=>{const has=amen(k).length;if(!has&&H.ch>1)mood(g,-2);return has});if(!g.plan.length&&H.ch>=1){const k=A.find(k=>amen(k).length);if(k)g.plan=[k]}}return true}
 if(g.st=='rest'){if(g.need>0){g.wb=(g.wb||0)+dt;g.m=max(0,g.m-dt*.55/q);if(g.wb>70*q){g.need=0;wants=wants.filter(w=>!(w.g==g&&w.ty=='bag'&&!w.by));mood(g,-10,'Where is my trunk?')}return true}if((g.w-=dt)>0)return true;return next(g)}
 if(g.st=='toam'){if(go(g,dt,4.4*(F.sp||1))){g.st='am';const a=g.seat.a;g.w=a.dur;g.sat=1;if(a.want){g.want=want(pick(a.want),g.x,g.z,g);g.ww=0}if(a.ga){const v=H.ga[a.ga[a.ga.length>1?floor(g.seat.i/2):0]];if(v<12){mood(g,-11*(F.heat||1),a.k=='eat'?'No water for the kitchen':'The bath is cold');g.half=1}else mood(g,v>45?6:1,v>45&&a.k=='soak'?'Perfect bath':'')}}return true}
 if(g.st=='am'){const a=g.seat.a;turn(g,a.k=='cult'?PI:0,dt*4);if(g.want){g.ww+=dt;g.m=max(0,g.m-dt*.32/q);if(g.ww>52*q){wants=wants.filter(w=>w!=g.want);g.want=null;g.half=1;mood(g,-11,'Nobody came')}return true}if((g.w-=dt)>0)return true;const v=round5(price()*a.pay*(g.half?.4:1));pay(...a.till,v);say(g.x,g.z,'+'+money(v),'#ffe08a');mood(g,g.half?0:7);g.half=0;a.taken[g.seat.i]=null;g.seat=null;g.sat=0;return next(g)}
 if(g.st=='toam?'){g.m=max(0,g.m-dt*.3);if((g.w-=dt)<0)return next(g,1);return true}
 if(g.st=='tosleep'){if(go(g,dt,4.4*(F.sp||1))){g.st='sleep';g.lie=1;g.nz=0;g.woke=0;g.w=R(11,15)*(F.long||1);if(F.loud&&random()<.6){const r=g.r;job('Hush the actor',...r.door,.9,14,()=>mood(g,4,'Bows'),()=>{for(const o of guests)if(o!=g&&o.lie&&hypot(o.x-g.x,o.z-g.z)<13)wake(o)})}}return true}
 if(g.st=='sleep'){const r=g.r;if(sunk(r.i)){g.m=max(0,g.m-dt*1.1*(F.sink||1))}if((g.w-=dt)>0)return true;g.lie=0;if(!g.woke){mood(g,4);bump('quiet')}else mood(g,-2);const m=g.m;r.dirty=F.clean?0:1;r.shine=0;const tip=round5(price()*R(.2,.35)*F.tip*(m/70));pay(...r.till,tip);bump('served');if(m>=74)bump('happy');{const d=min(5,1.4+m/21)-H.rating;rate(d*(d>0?.16:.05)*(F.fame||1),F.n+': '+(m>=88?'wonderful stay':m>=74?'happy':m>=50?'it was all right':(g.why||'unhappy').toLowerCase()))}say(g.x,g.z,m>=88?'Wonderful stay':m>=74?'Happy':m>=50?'It was all right':'Never again',m>=74?'#c9f5b4':m>=50?'#fff5e1':'#ffb3a1');leave(g);return true}
 if(g.st=='out')return!go(g,dt,5);return true}
function next(g,skip){const k=g.plan[0];if(skip)g.plan.shift();if(k&&!skip){for(const a of amen(k)){const A=L0.am[a.id];A.taken??=[];const i=A.seats.findIndex((s,i)=>!A.taken[i]);if(i>=0){A.taken[i]=g;g.plan.shift();g.seat={a:A,i};g.st='toam';walkTo(g,...A.seats[i]);return true}}g.st='toam?';g.w=8;return true}if(g.plan.length)return next(g);g.st='tosleep';walkTo(g,...g.r.bed);return true}
const wake=g=>{if(g.woke)return;g.woke=1;mood(g,-13*(g.F.noise||1),'Woken up!');snd.bad()};
const job=(k,x,z,d,ttl,ok,fail,o={})=>{jobs.push({k,x,z,d,p:0,ttl,T:ttl,ok,fail,...o})};

/* ---------- carrying: player and staff use the same stations and wants ---------- */
const cap=()=>built.cap||built.litter?5:3;
const demand=ty=>wants.filter(w=>w.ty==ty&&!w.by).length+GA.reduce((a,g)=>a+(g.ty==ty?(H.ga[g.id]<34?2:H.ga[g.id]<66?1:0):0),0);
const held=ty=>P.carry.filter(c=>c.ty==ty).length;
function fulfil(w,who){wants=wants.filter(o=>o!=w);bump(kindOf(w.ty));if(w.ev&&ev)hit(w.x,w.z);else if(w.g){if(w.ty=='bag'){w.g.need--;if(w.g.need<=0)mood(w.g,8,'My trunk!')}else{w.g.want=null;mood(w.g,mix(13,5,min(1,w.g.ww/40)),'Lovely')}if(who&&who.T.mood)mood(w.g,who.T.mood*.6)}snd.clean()}
function feed(g){H.ga[g.id]=min(100,H.ga[g.id]+g.add);bump(g.ty);snd.coin(H.ga[g.id]/100);const wasSunk=g.r&&H.ga[g.id]<=g.add+.01;if(wasSunk)dirtyMap=true}
function playerCarry(dt){P.pick-=dt;if(P.pick>0)return;const near=(o,r=2.2)=>hypot(P.x-o.x,P.z-o.z)<r;
 for(let i=0;i<P.carry.length;i++){const c=P.carry[i];let w=c.w?(near(c.w,2.5)?c.w:null):wants.find(w=>w.ty==c.ty&&(!w.by||w.by==P)&&near(w,2.5));if(c.w&&!wants.includes(c.w)){P.carry.splice(i,1);return}if(w){P.carry.splice(i,1);P.pick=.25;fulfil(w);return}
  const g=GA.find(g=>g.ty==c.ty&&near(g,2.5)&&H.ga[g.id]<78);if(g){P.carry.splice(i,1);P.pick=.25;feed(g);say(g.x,g.z,g.ty=='wood'?'Warmer':g.ty=='water'?'Filled':'Brighter','#c9f5b4');return}
  if(!c.w&&!demand(c.ty)){c.idle=(c.idle||0)+dt+.02;if(c.idle>9){P.carry.splice(i,1);return}}else c.idle=0}
 if(P.carry.length>=cap())return;
 for(const s of ST)if(near(s)){if(s.ty=='bag'){const w=wants.find(w=>w.ty=='bag'&&!w.by);if(w){w.by=P;P.carry.push({ty:'bag',w,c:w.g?w.g.bc:C.wood});P.pick=.28;snd.step();return}}else if(demand(s.ty)>held(s.ty)){P.carry.push({ty:s.ty});P.pick=.28;snd.step();return}}
 const k=stars.findIndex(s=>near(s,1.9));if(k>=0){stars.splice(k,1);P.carry.push({ty:'star'});P.pick=.1;snd.coin(.9)}}
function staffStep(m,dt){const T=m.T,cyc=nightness(),nb=T.shy?!guests.some(g=>!g.lie&&hypot(g.x-m.x,g.z-m.z)<6):0,sp=(T.sp||1)*(T.night?mix(.75,1.35,cyc):1)*(nb?1.25:1)*(m.boost>0?1.35:1);m.boost=max(0,(m.boost||0)-dt);const busy=m.w||m.r;
 m.e=clamp(m.e-dt*(busy||m.job=='desk'&&queue.length?.25:.08)*(T.en||1),0,100);H.crew[m.job].e=m.e;const tired=m.e<26;m.tired=m.e<30;m.k=sp*(tired?.5:1);
 if(m.e<50&&hypot(P.x-m.x,P.z-m.z)<1.8&&!P.carry.length){m.pr=(m.pr||0)+dt;if(m.pr>.8){m.pr=0;m.e=min(100,m.e+40*(S.era==2?1.6:1));if(T.praise)m.boost=40;say(m.x,m.z,T.praise?'Walking on air':'Thank you, chief','#c9f5b4');snd.clean()}}else m.pr=0;
 if(m.st=='rest'){if(go(m,dt,4.4)){m.e=min(100,m.e+dt*(built.rest?6.5:3));if(m.e>92){m.st='';if(m.job=='desk')walkTo(m,...deskSpot())}}return}
 if(tired&&!busy&&!ev){m.st='rest';walkTo(m,L0.rest[0]+R(-1,1)+1.6,L0.rest[1]+R(-.6,1.4));return}
 const oops=()=>{if(S.era==3&&random()<.05)pest(m.x,m.z,'A spell slipped')};
 if(m.job=='desk'){go(m,dt,4.4);return}
 if(m.job=='maid'||m.job=='maid2'){if(!m.r){const r=rooms.filter(r=>r.dirty&&!r.m).sort((a,b)=>hypot(a.x-m.x,a.z-m.z)-hypot(b.x-m.x,b.z-m.z))[0];if(r){r.m=m;m.r=r;walkTo(m,...loc(r,0,1.4))}}if(go(m,dt,4.8*m.k)&&m.r){const r=m.r;m.ph+=dt*6;if(r.dirty){scrub(r,dt/3.4*m.k*(T.work||1),m);takings(m,r.till);if(!r.dirty)oops()}else{r.m=null;m.r=null}}else if(m.r&&!m.r.dirty){m.r.m=null;m.r=null;m.path=[]}return}
 const mine=m.job=='hand'||m.job=='bell'?HAND[S.era]:['drink','tea','scroll','potion'];
 if(!m.w){let w=wants.find(w=>!w.by&&mine.includes(kindOf(w.ty))&&(w.t>1||w.ev)),src;if(!w){const g=GA.filter(g=>mine.includes(g.ty)&&H.ga[g.id]<56&&!g.by).sort((a,b)=>H.ga[a.id]-H.ga[b.id])[0];if(g)w=g}
  if(w){const ss=[...ST.filter(s=>s.ty==w.ty),...(w.ty=='star'?stars:[])].sort((a,b)=>hypot(a.x-m.x,a.z-m.z)-hypot(b.x-m.x,b.z-m.z));src=ss[0];if(src){w.by=m;m.w=w;m.ld=0;m.src=src;walkTo(m,src.x,src.z)}}}
 if(m.job=='bell'&&!m.w){if(m.tk&&!piles.includes(m.tk)){m.tk=null;m.path=[]}if(!m.tk&&(m.tk=piles.filter(p=>p.v>price()*.4).sort((a,b)=>b.v-a.v)[0]))walkTo(m,m.tk.x,m.tk.z);if(m.tk){if(go(m,dt,4.9*m.k)){takings(m,[m.tk.x,m.tk.z]);m.tk=null}return}}else m.tk=null;
 if(m.w){const w=m.w;if(w.add==null&&!wants.includes(w)){m.w=null;m.ld=0;m.path=[];return}if(go(m,dt,4.7*m.k)){if(!m.ld){m.ld=1;m.item=w.ty;const i=stars.indexOf(m.src);if(i>=0)stars.splice(i,1);walkTo(m,w.x,w.z)}else{m.ld=0;m.w=null;w.by=null;if(w.add!=null)feed(w);else fulfil(w,m);oops()}}}
 else if(!m.path.length&&hypot(m.x-L0.rest[0],m.z-L0.rest[1])>30)walkTo(m,L0.desk[0][0]+3,L0.desk[0][1]+4.6);else go(m,dt,4)}
/* staff hand over any money left where they work */
const takings=(m,[x,z])=>{for(const p of piles)if(!p.dead&&abs(p.x-x)<.1&&abs(p.z-z)<.1){S.cash+=p.v;p.v=0;p.dead=1;snd.cash()}piles=piles.filter(p=>!p.dead)};
const scrub=(r,k,who)=>{r.p=(r.p||0)+k;if(random()<.3)spark(r.x+R(-1.4,1.4),(hgt(r.x,r.z)??0)+R(.7,1.6),r.z+R(-2,2),0,1.5,0,.5,[1,.95,.7],.6,0);if(r.p>=1){r.p=0;r.dirty=0;r.shine=who&&who.T.shine||0;bump('clean');say(r.x,r.z,'Spotless');snd.clean()}};
const nightness=()=>.5-.5*cos(t/150*TAU-.6);
function pest(x,z,why){if(pests.length<7&&!(built.ward&&!ev&&random()<.45))pests.push({x,z,a:R(0,TAU),t:0,path:[],w:0,ev:!!ev});if(why)say(x,z,why,'#ffb3a1')}
function pestStep(q,dt){q.t+=dt;const d=hypot(P.x-q.x,P.z-q.z);if(d<1.45){q.dead=1;bump('catch');snd.clean();say(q.x,q.z,['Shooed','Caught','Caught','Turned back'][S.era],'#c9f5b4');if(q.ev&&ev)hit(q.x,q.z);else S.cash+=round5(price()*.3);return}
 if(!q.path.length&&(q.w-=dt)<0){for(let i=0;i<8;i++){const a=d<6?atan2(q.x-P.x,q.z-P.z)+R(-1,1):R(0,TAU),l=R(4,9),x=q.x+sin(a)*l,z=q.z+cos(a)*l;if(free1(cell(x,z))&&clear(q.x,q.z,x,z)){q.path=[[x,z]];break}}q.w=d<6?.15:R(.5,1.6)}go(q,dt,d<7?5.4:3);if(!q.ev){for(const g of guests)if(!g.lie&&hypot(g.x-q.x,g.z-q.z)<4)g.m=max(0,g.m-dt*.8);if(q.t>55)q.dead=1}}

/* ---------- set pieces ---------- */
const nightCfg=()=>CH[S.era][H.ch]&&CH[S.era][H.ch].night;
const evSpots=()=>{let a=L0.spots;if(L0.farSpots)for(const k in L0.farSpots)if(built[k])a=a.concat(L0.farSpots[k]);if(S.era==3)a=a.concat(rooms.map(r=>loc(r,0,5)));return a.filter(([x,z])=>free1(cell(x,z)))};
function startNight(){const d=nightCfg();ev={d:{...d,T:Math.round(d.T*1.25/5)*5,need:max(4,Math.round(d.need*(1-.14*min(4,H.fails||0))))},t:0,done:0,w:.5,noise:0};for(const p of pests)p.ev=true;banner(ev.d.n,ev.d.s,4200);snd.fanfare();snd.boom()}
function hit(x,z){if(!ev)return;ev.done++;S.cash+=round5(price()*.12);confetti(x,(hgt(x,z)??0)+1.5,z,10);if(ev.done>=ev.d.need)endNight(true)}
function endNight(ok){const d=ev.d;ev=null;wants=wants.filter(w=>!w.ev);jobs=jobs.filter(j=>!j.ev);pests=pests.filter(p=>!p.ev);P.carry=P.carry.filter(c=>!c.w||wants.includes(c.w));if(!ok){evWait=12;H.fails=(H.fails||0)+1;banner('So close','Catch your breath. The next try is a little easier',3600);snd.bad();return}
 const c=H.ch,gift=round5(130*(c+1)*K());S.cash+=gift;rate(.15);bump('nights');H.ch++;H.fails=0;H.base={...H.cnt};snd.fanfare();for(let i=0;i<4;i++)burst(L0.ribbon[0]+R(-18,18),R(20,30),R(-22,-8),pick([[1.6,.45,.2],[.3,1.3,1.3],[1.4,.4,1]]));if(H.ch>=6){H.ch=6;H.done=1;ui.finished(CH[S.era][5].end,gift)}else ui.chapter(H.ch,gift);save()}
function nightStep(dt){ev.t+=dt;const d=ev.d;if(ev.t>d.T)return endNight(false);const live=jobs.filter(j=>j.ev).length+wants.filter(w=>w.ev).length+pests.filter(p=>p.ev).length;if((ev.w-=dt)<0&&live<8){ev.w=d.T/d.need*.55*R(.7,1.2);const ks=Object.keys(d.mix);let r=random()*ks.reduce((a,k)=>a+d.mix[k],0),k=ks[0];for(const q of ks){r-=d.mix[q];if(r<=0){k=q;break}}const used=[...jobs,...wants];const sp=evSpots().filter(s=>!used.some(u=>hypot(u.x-s[0],u.z-s[1])<3)),s=pick(sp.length?sp:evSpots());
  if(k=='carry')want(EVT[S.era][H.ch-1],s[0],s[1],null,{ev:1});else if(k=='catch')pest(...s);else job(d.fix,s[0],s[1],.7,99,()=>hit(s[0],s[1]),null,{ev:1})}
 if(d.quiet){const z=zoneAt(P.x,P.z);if(hypot(P.vx,P.vz)>5.6&&z&&z.q)ev.noise+=dt;if(ev.noise>3.2){ev.noise=0;ev.done=max(0,ev.done-3);say(P.x,P.z,'The shogun stirs. Walk!','#ffb3a1');snd.bad()}}}

/* ---------- chapter progress ---------- */
const goalNow=(k)=>k=='room'?full():k=='decor'?H.decor.length:k=='rating'?H.rating:cnt(k)-(H.base[k]||0);
const goals=()=>{const c=CH[S.era][H.ch];return c&&c.goals?c.goals.map(([k,n,s])=>({k,n,s,v:min(n,goalNow(k)),ok:goalNow(k)>=n-1e-3})):[]};
const padsLeft=()=>L0.pads.filter(p=>p[4]<=H.ch&&!built[p[0]]);
const ready=()=>H.open&&!H.done&&!padsLeft().length&&goals().every(g=>g.ok);
function build(p){const id=p[0];built[id]=1;const[x,z]=padXZ(p);anim={p,t:0,x,z};snd.build();sync();ui.rebuild();const y=hgt(x,z)??0;for(let k=0;k<40;k++){const a=R(0,TAU);spark(x+cos(a)*2.5,y+.3,z+sin(a)*2.5,cos(a)*4,R(1,5),sin(a)*4,1.6,[.5,.42,.32],.9,-3,2.5)}confetti(x,y+2,z,30);if(p[1]=='job'){delete built[id];built[id]=1;ui.hire(id)}if(id=='s1'&&!H.open)banner('Ready for guests','Walk to the front steps and cut the ribbon',3500);save()}
function hire(id,i){H.crew[id]={i,e:100};staff=staff.filter(s=>s.job!=id);sync();save()}
/* hiring from the Staff panel works from anywhere, and ahead of the chapter that asks for it */
const hireable=()=>L0.pads.filter(p=>p[1]=='job'&&!built[p[0]]),owed=p=>cost(p)-(H.paid[p[0]]||0);
function takeOn(id){const p=padOf(id),c=owed(p);if(built[id]||S.cash<c||anim)return false;S.cash-=c;H.paid[id]=cost(p);build(p);return true}
const furnCost=s=>round5(SLOT[s][1]*K()*(1+.16*max(0,H.ch-1)));
function furnish(r,s,o){const c=furnCost(s);if(S.cash<c||r.f[s]==o+1)return false;S.cash-=c;r.f[s]=o+1;H.f[r.i]=r.f;snd.build();const y=hgt(r.x,r.z)??0;confetti(r.x,y+2,r.z,14);ui.rebuild();save();return true}
const decoCost=i=>round5(DECO[S.era][i][1]*K()*(1+.1*H.decor.length));
const decoOk=(x,z)=>{const c=cell(x,z);return free1(c)&&!H.decor.some(d=>hypot(d.x-x,d.z-z)<1.6)&&![...ST,...L0.desk.map(d=>({x:d[0],z:d[1]})),{x:L0.ribbon[0],z:L0.ribbon[1]}].some(s=>hypot(s.x-x,s.z-z)<2.2)&&abs(x)>1.4};
function place(i,x,z,a){const c=decoCost(i);if(S.cash<c||!decoOk(x,z))return false;S.cash-=c;H.decor.push({t:i,x,z,a});snd.build();confetti(x,(hgt(x,z)??0)+1,z,14);ui.rebuild();save();return true}
function startOpening(){openT=0;tgt=null;crowd=[];const[,rz]=L0.ribbon;for(let i=0;i<20;i++){const s=i%2?1:-1,q=mkGuest(s*R(2.6,4.6),rz+1.6+floor(i/2)*(S.era==3?.5:1.3));q.a=s>0?-PI/2:PI/2;q.cheer=1;q.bag=0;q.st='crowd';if(hgt(q.x,q.z)!=null)crowd.push(q)}snd.fanfare();banner(S.name,'Grand opening · '+E.place,7600);for(const s of[-1,1])confetti(s*4,3,rz,120)}
function opening(dt){if(random()<dt*(calm?.8:2.6)){burst(R(-26,26),R(22,34),R(-26,-10),pick([[1.6,.45,.2],[.3,1.3,1.3],[1.6,1.1,.35],[1.4,.4,1],[.5,.7,1.7]]),calm?30:75);snd.boom()}if(random()<dt*2)confetti(R(-7,7),6,L0.ribbon[1]+R(0,8),14);P.x=mix(P.x,0,dt*2);P.z=mix(P.z,L0.ribbon[1]+1.4,dt*2);turn(P,0,dt*5);P.cheer=1;
 if(openT>8.6){openT=-1;P.cheer=0;H.open=true;H.ch=1;H.base={...H.cnt};const gift=290*K();S.cash+=gift;say(0,L0.ribbon[1],'Opening gala +'+money(gift),'#ffe08a');for(const q of crowd){q.cheer=0;if(queue.length<4){q.st='queue';q.bag=q.F.bags?1:0;queue.push(q);walkTo(q,...qpos(queue.length-1))}else{q.st='out';leave(q)}guests.push(q)}crowd=[];spawnT=14;save();ui.chapter(1,0)}}

/* ---------- one step of the world ---------- */
function movePlayer(dt,ix,iz,yaw){const busy=openT>=0||paused||titleOn;let l=hypot(ix,iz);if(busy)l=0;const top=(soft&&S.era==1?4.7:8.4)*(built.litter?1.18:1);if(l>.12){tgt=null;const k=min(1,l)/l,c=cos(yaw),s=sin(yaw);P.vx=(ix*c+iz*s)*k*top;P.vz=(iz*c-ix*s)*k*top}
 else if(tgt&&!busy){const w=tgt[0],dx=w[0]-P.x,dz=w[1]-P.z,d=hypot(dx,dz);if(d<max(.25,top*dt)){tgt.shift();if(!tgt.length)tgt=null,P.vx=P.vz=0}else if((tgt.life=(tgt.life??30)-dt)<0)tgt=null,P.vx=P.vz=0;else P.vx=dx/d*top,P.vz=dz/d*top}else P.vx=P.vz=0;
 const v=hypot(P.vx,P.vz),b=L0.bound,ok=(x,z)=>{if(x<b[0]||x>b[2]||z<b[1]||z>b[3])return false;const h=hgt(x,z);return h!=null&&abs(h-P.y)<.62};let nx=P.x+P.vx*dt,nz=P.z+P.vz*dt;
 for(const w of walls){const qx=clamp(nx,w[0],w[2]),qz=clamp(nz,w[1],w[3]);const dx=nx-qx,dz=nz-qz,d=hypot(dx,dz);if(d<.4){if(d>1e-4){nx=qx+dx/d*.4;nz=qz+dz/d*.4}else{const o=[nx-w[0],w[2]-nx,nz-w[1],w[3]-nz],m=min(...o),i=o.indexOf(m);if(i==0)nx=w[0]-.4;if(i==1)nx=w[2]+.4;if(i==2)nz=w[1]-.4;if(i==3)nz=w[3]+.4}}}
 if(ok(nx,nz)){P.x=nx;P.z=nz}else if(ok(nx,P.z))P.x=nx;else if(ok(P.x,nz))P.z=nz;else if(hgt(P.x,P.z)==null){P.x=L0.start[0];P.z=L0.start[1]}P.y=hgt(P.x,P.z)??P.y;
 P.mv=mix(P.mv,min(1,v/8),min(1,dt*12));if(v>.5)turn(P,atan2(P.vx,P.vz),dt*14);stepT-=v*dt;if(v>1&&stepT<0){stepT=3;const q=S.era==1&&v>5.6&&(zoneAt(P.x,P.z)||{}).q&&!felt(P.x);q?snd.chirp():snd.step()}}
const felt=x=>x<-10&&built.runner||x>10&&built.runner2;
function step(dt){if(titleOn&&!tour||paused)return;if(dirtyMap){dirtyMap=false;sync();ui.rebuild()}H.play+=dt;S.cash+=passive()*dt;const v=hypot(P.vx,P.vz);
 if(anim){anim.t+=dt;if(anim.t>1){anim=null;ui.rebuild()}}
 goal=null;const left=padsLeft();pads=!H.open?(built.s1?[]:left.slice(0,1)):ev?[]:left.slice(0,H.ch>=3?3:2);
 for(const p of pads){const[x,z]=padXZ(p),c=cost(p),paid=H.paid[p[0]]||0;if(hypot(P.x-x,P.z-z)<1.9&&!anim&&openT<0){const q=min(S.cash,c-paid,max(c*dt/1.5,20*K()*dt));if(q>0){S.cash-=q;H.paid[p[0]]=paid+q;if(random()<dt*22)spark(P.x,P.y+1.6,P.z,(x-P.x)*2+R(-1,1),4,(z-P.z)*2+R(-1,1),-.4,C.cash,.6),snd.coin(H.paid[p[0]]/c);if(H.paid[p[0]]>=c-.01)build(p)}}}
 if(built.s1&&!H.open&&openT<0){goal=[...L0.ribbon,'Cut the ribbon'];if(abs(P.x-L0.ribbon[0])<3&&abs(P.z-L0.ribbon[1])<1)startOpening()}
 if(openT>=0){openT+=dt;opening(dt);return}
 if(H.open){
  if(ev)nightStep(dt);else if(ready()){evWait-=dt;const e=nightCfg();if(evWait<0){goal=[...L0.ribbon,'Begin: '+e.n];if(hypot(P.x-L0.ribbon[0],P.z-L0.ribbon[1])<1.6&&(ready.t=(ready.t||0)+dt)>.7){ready.t=0;startNight()}}}
  const vac=rooms.some(r=>!r.g&&!r.dirty&&!sunk(r.i));spawnT-=dt*(ev?0:1);if(spawnT<0&&queue.length<(vac?4:2)){spawnT=interval();const q=mkGuest(L0.spawn[0]+R(-1,1),L0.spawn[1]);q.y=0;walkTo(q,...qpos(queue.length));queue.push(q);guests.push(q)}
  queue.forEach((q,i)=>{const[x,z]=qpos(i);if(hypot(q.x-x,q.z-z)>.15){const e=q.path[q.path.length-1];if(!e||hypot(e[0]-x,e[1]-z)>.2){if(hypot(q.x-x,q.z-z)<9)q.path=[[x,z]];else walkTo(q,x,z)}}if(go(q,dt,5.2*(q.F.sp||1)*(hypot(q.x-x,q.z-z)>14?1.3:1))){turn(q,PI,dt*8);if(!ev)q.pat-=dt*(vac?1:.45)/([66,50,40][S.rate]*q.F.pat*ease()*(1-.04*S.era));if(q.pat<=0){queue.splice(i,1);if(vac){rate(-.05,q.F.n+' left the queue unserved');say(q.x,q.z,'Too slow!','#ffb3a1');snd.bad()}else say(q.x,q.z,'Fully booked');leave(q)}}});
  const f=queue[0],sd=staff.find(s=>s.job=='desk'),staffed=sd&&sd.st!='rest'&&hypot(sd.x-deskSpot()[0],sd.z-deskSpot()[1])<1.5;let side=null;const me=L0.desk.some((d,i)=>{if(hypot(P.x-d[0],P.z-d[1])<2.3){side=L0.desk.length>1?i:null;return true}return false});const here=f&&hypot(f.x-qpos(0)[0],f.z-qpos(0)[1])<.6,r=here&&(me||staffed)?assign(me?side:null,me):null;hint=here&&me&&!r?(S.era==2&&side!=null&&rooms.some(r=>!r.g&&!r.dirty)?(side?'East':'West')+' bank is full':'No clean suite is free'):'';
  if(r){deskP+=dt/(me?.8:1.9/sd.k);if(deskP>=1){deskP=0;checkin(r,me)}}else deskP=max(0,deskP-dt);
  guests=guests.filter(g=>g.st=='queue'||guestStep(g,dt));
  for(const w of wants)w.t+=dt;
  for(const r of rooms)if(r.dirty&&hypot(P.x-r.x,P.z-r.z)<3.6)scrub(r,dt/1.2);
  for(const m of staff)staffStep(m,dt);
  playerCarry(dt);
  for(const j of jobs){if(hypot(P.x-j.x,P.z-j.z)<2&&(j.p+=dt/j.d)>=1){j.dead=1;snd.clean();j.ok&&j.ok()}else if((j.ttl-=dt)<0){j.dead=1;j.fail&&j.fail()}}jobs=jobs.filter(j=>!j.dead);
  for(const q of pests)pestStep(q,dt);pests=pests.filter(q=>!q.dead);
  if(!ev&&H.ch>=2&&(pestT-=dt)<0){const w=goals().some(g=>g.k=='catch'&&!g.ok);pestT=w?R(14,22):R(50,80);const s=pick(evSpots());pest(s[0],s[1])}
  if(!ev&&H.ch>=2&&guests.some(g=>g.F.pest&&g.st=='toroom'&&!g.pd&&(g.pd=1)&&random()<.55)){const s=pick(evSpots());pest(s[0],s[1],['Photographer!','Monkey!','Cat!','Achoo!'][S.era])}
  for(const g of GA){const b=H.ga[g.id];let u=g.use*(ev?.4:1)*(1+.05*H.ch)*(H.ch<3?.7:.85);if(S.era==2&&built.canal&&H.sl===g.id)u-=1.9;H.ga[g.id]=clamp(b-u*dt,0,100);if(g.r&&b>0&&H.ga[g.id]<=0){dirtyMap=true;say(g.x,g.z,'The island is sinking','#ffb3a1');snd.bad()}else if(b>22&&H.ga[g.id]<=22)snd.low()}
  if(built.canal&&S.era==2){let on=false;L0.levers.forEach((l,i)=>{if(hypot(P.x-l[0],P.z-l[1])<1.5&&H.sl!==i){on=true;if((leverT+=dt)>.6){leverT=0;H.sl=i;say(l[0],l[1],['Water to the baths','Water to the garden','Water to the kitchen'][i],'#c9f5b4');snd.build()}}});if(!on)leverT=0}
  if(S.era==3&&(starT-=dt)<0&&stars.length<(ev?12:7)){starT=ev?1.6:3.6;const s=pick(evSpots());stars.push({x:s[0]+R(-2.4,2.4)*.6,z:s[1]+R(-2,2)*.6,t:0,ty:'star'})}for(const s of stars)s.t+=dt;
  if(S.era==1&&v>5.6&&!felt(P.x)){const z=zoneAt(P.x,P.z);if(z&&z.q)for(const g of guests)if(g.lie&&!g.woke&&hypot(g.x-P.x,g.z-P.z)<7.5&&(g.nz+=dt*(g.F.noise||1))>.75)wake(g)}
  if(!ev&&H.ch>1&&(memoT-=dt)<0&&!memoOn)ui.memo();if(memoOn&&(memoAge-=dt)<0)ui.memoOff()}
 for(const p of piles)if(hypot(P.x-p.x,P.z-p.z)<3.2){S.cash+=p.v;p.dead=1;say(p.x,p.z,'+'+money(p.v),'#b9f0a8',2);snd.cash();const y=hgt(p.x,p.z)??0;for(let i=0;i<9;i++)spark(p.x,y+.6,p.z,(P.x-p.x)*3+R(-2,2),R(3,6),(P.z-p.z)*3+R(-2,2),-.42,C.cash,.55)}piles=piles.filter(p=>!p.dead);
 if(!goal)goal=advise();
 if(H.done&&!anim){const p=padXZ(padOf('lift')),inn=hypot(P.x-p[0],P.z-p[1])<1.7;if(inn&&!liftIn)ui.lift();liftIn=inn}}
const near2=(a,k)=>a.reduce((b,o)=>!b||hypot(o.x-P.x,o.z-P.z)<hypot(b.x-P.x,b.z-P.z)?o:b,null);
/* the one line at the bottom: what is most worth doing now */
function advise(){const c=P.carry[0];if(ev){if(c){const w=c.w||near2(wants.filter(w=>w.ty==c.ty&&(!w.by||w.by==P)));if(w)return[w.x,w.z,'Deliver: '+(w.ty=='bag'?'trunk':w.ty)]}const o=near2([...jobs.filter(j=>j.ev),...pests.filter(p=>p.ev)]),w=wants.find(w=>w.ev&&!w.by);if(o)return[o.x,o.z,o.k||PESTDO[S.era]+' the '+PEST[S.era].toLowerCase()];if(w){const s=near2([...ST.filter(s=>s.ty==w.ty),...(w.ty=='star'?stars:[])]);if(s)return[s.x,s.z,w.ty=='bag'?'Pick up a trunk':'Fetch: '+w.ty]}return null}
 if(c){const w=c.w||near2(wants.filter(w=>w.ty==c.ty&&(!w.by||w.by==P)));if(w)return[w.x,w.z,'Deliver: '+(c.ty=='bag'?'trunk':c.ty)];const g=GA.filter(g=>g.ty==c.ty&&H.ga[g.id]<78).sort((a,b)=>H.ga[a.id]-H.ga[b.id])[0];if(g)return[g.x,g.z,{wood:'Feed the fire: ',water:'Fill: ',star:'Light: '}[c.ty]+g.n]}
 const d=rooms.find(r=>r.dirty&&!r.m),fr=rooms.some(r=>!r.g&&!r.dirty&&!sunk(r.i)),sd=staff.find(s=>s.job=='desk');
 if(queue[0]&&fr&&(!sd||sd.st=='rest'))return[...L0.desk[S.era==2&&queue[0].F.f=='Egypt'?1:0],S.era==2&&queue[0].F.f?'Check in '+(queue[0].F.f=='Rome'?'Rome: west desk':'Egypt: east desk'):'Check guests in at the desk'];
 if(d&&!fr&&!staff.some(s=>s.job=='maid'&&s.st!='rest'))return[...loc(d,0,2),'Clean the suite'];
 const best=pads.find(p=>S.cash>=cost(p)-(H.paid[p[0]]||0));if(best){const[x,z]=padXZ(best);return[x,z,(best[1]=='job'?'Hire: ':'Build: ')+best[2]]}
 const gs=H.open&&goals().find(g=>!g.ok&&(g.k=='room'||g.k=='decor'));if(gs&&gs.k=='room'){const r=rooms.filter(r=>!r.f.every(Boolean)).sort((a,b)=>b.f.filter(Boolean).length-a.f.filter(Boolean).length||hypot(a.x-P.x,a.z-P.z)-hypot(b.x-P.x,b.z-P.z))[0];if(r&&S.cash>=furnCost(r.f.indexOf(0))*1.3)return[...loc(r,0,2),'Furnish this suite']}
 if(!H.open)return pads[0]?[0,0,'Save up for: '+pads[0][2],1]:null;
 const j=near2(jobs);if(j)return[j.x,j.z,j.k];
 if(d&&(!staff.some(s=>s.job=='maid')||!fr))return[...loc(d,0,2),'Clean the suite'];
 const low=GA.filter(g=>H.ga[g.id]<34).sort((a,b)=>H.ga[a.id]-H.ga[b.id])[0],w=wants.find(w=>!w.by),ty=low?low.ty:w&&w.ty;if(ty){const s=near2([...ST.filter(s=>s.ty==ty),...(ty=='star'?stars:[])]);if(s)return[s.x,s.z,(ty=='bag'?'Pick up a trunk':'Fetch: '+ty)+(low?' for the '+low.n.toLowerCase():'')]}
 if(piles.reduce((a,p)=>a+p.v,0)>price()*1.2){const p=piles.reduce((a,b)=>b.v>a.v?b:a);return[p.x,p.z,'Collect the takings']}
 const q=near2(pests);if(q)return[q.x,q.z,PESTDO[S.era]+' the '+PEST[S.era].toLowerCase()];
 if(gs&&gs.k=='decor'&&S.cash>=decoCost(0))return[0,0,'Open Decorate and place something pretty',1];
 if(H.done)return[...padXZ(padOf('lift')),S.h.every(h=>h.done)?'Every hotel is complete. Ride the lift anywhere':'Step into the Time Lift'];
 if(pads[0])return[0,0,'Save up for: '+pads[0][2]+' ('+money(cost(pads[0])-(H.paid[pads[0][0]]||0))+')',1];return null}

/* ---------- save data ---------- */
const KEY='grand-epoch-2',freshH=()=>({b:{},paid:{},open:false,rating:3,earned:0,ch:0,cnt:{},base:{},f:{},decor:[],crew:{},ga:{},sl:1,play:0,done:0});
const fresh=n=>({v:2,name:n,cash:260,era:0,total:0,rate:1,h:ERAS.map(freshH)});
function load(era){S.era=era;E=ERAS[era];L0=PLAN[era];H=S.h[era];built=H.b;guests=[];queue=[];crowd=[];rooms=[];piles=[];floats=[];wants=[];jobs=[];pests=[];stars=[];staff=[];anim=null;openT=-1;deskP=0;spawnT=3;pestT=40;memoT=70;whyR=[];ev=null;evWait=0;liftIn=false;tgt=null;soft=false;for(const k in L0.am)L0.am[k].taken=[];for(const p of L0.pads)if(p[1]=='job'&&built[p[0]]&&!H.crew[p[0]])H.crew[p[0]]={i:0,e:100};Object.assign(P,{x:L0.start[0],z:L0.start[1],y:0,a:PI,cheer:0,carry:[],vx:0,vz:0});sync();P.y=hgt(P.x,P.z)??0}
