/* TOWN MAP. Grows an island around whatever plots are in town.json: coast, beach, roads, pavement, trees, traffic.
   Adding a house = one entry in houses + one entry in plots. Nothing here names a house. */
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PLOT=4;
function buildTown(T){
  const plots=T.plots,m=T.margin||5,minX=Math.min(...plots.map(p=>p.gridX)),minY=Math.min(...plots.map(p=>p.gridY)),maxX=Math.max(...plots.map(p=>p.gridX))+PLOT,maxY=Math.max(...plots.map(p=>p.gridY))+PLOT;
  const X0=minX-m,Y0_=minY-m,W=maxX-minX+m*2+2,H=maxY-minY+m*2,seed=T.seed||1;
  const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+seed*1013|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
  const nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=t=>t*t*(3-2*t);return lerp(lerp(hash(i,j),hash(i+1,j),s(u)),lerp(hash(i,j+1),hash(i+1,j+1),s(u)),s(v))};
  const t=[];const at=(x,y)=>x<0||y<0||x>=W||y>=H?'water':t[y*W+x];const put=(x,y,v)=>{if(x>=0&&y>=0&&x<W&&y<H)t[y*W+x]=v};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const gx=x+X0+.5,gy=y+Y0_+.5,ex=gx-maxX,dx=Math.max(minX-gx,ex,0),dy=Math.max(minY-gy,gy-maxY,0),east=ex>0,d=Math.hypot(dx*(east?.72:1),dy)+nz(gx*.45,gy*.45)*1.7-.6;
    t.push(d<(east?1.5:2.3)?'grass':d<3.5?'beach':'water')}
  const P=plots.map(p=>({...p,x:p.gridX-X0,y:p.gridY-Y0_}));
  for(const p of P)for(let j=0;j<PLOT;j++)for(let i=0;i<PLOT;i++)put(p.x+i,p.y+j,'plot');
  /* roads: visit every front door in turn, then loop home. Reusing asphalt is cheap, except on the way back, which makes a circuit */
  const door=p=>[p.x+1,p.y+PLOT+1],road=new Set,key=(x,y)=>y*W+x;
  const near=(x,y)=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(at(x+i,y+j)==='plot')return true;return false};
  const route=(A,B,back)=>{const D=new Map([[key(...A)*5+4,0]]),from=new Map,open=[[0,A[0],A[1],4]];const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const[c,x,y,d]=open.splice(bi,1)[0],k=key(x,y)*5+d;if(c>D.get(k))continue;if(x===B[0]&&y===B[1]){let q=k;while(q!==undefined){road.add(Math.floor(q/5));q=from.get(q)}return}
      dirs.forEach((v,e)=>{const nx=x+v[0],ny=y+v[1],n=at(nx,ny);if(n==='plot'||n==='water')return;const nk=key(nx,ny)*5+e;let parallel=0;if(!road.has(key(nx,ny)))for(const q of dirs)if(road.has(key(nx+q[0],ny+q[1])))parallel+=.8;
        const w=c+(n==='beach'?6:road.has(key(nx,ny))?(back?2.6:.7):1.3+parallel)+(near(nx,ny)?1.6:0)+(d!==4&&d!==e?1.1:0);if(!(D.get(nk)<=w)){D.set(nk,w);from.set(nk,k);open.push([w,nx,ny,e])}})}};
  for(let i=1;i<P.length;i++)route(door(P[i-1]),door(P[i]));if(P.length>2)route(door(P[P.length-1]),door(P[0]),true);
  if(P.length===1){const d=door(P[0]);for(let i=0;i<4;i++)road.add(key(d[0]+i,d[1]))}
  for(const k of road)t[k]='road';const pave=[];
  for(const k of road){const x=k%W,y=Math.floor(k/W);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(at(x+i,y+j)==='grass'){put(x+i,y+j,'pave');pave.push([x+i,y+j])}}
  /* decoration, seeded per cell so the town looks the same on every visit */
  const props=[],R=seeded(seed*77+1),front=(x,y)=>P.some(p=>{const dx=x-p.x,dy=y-p.y;return dx>=0&&dy>=0&&dx<PLOT+3&&dy<PLOT+3&&dx-dy>-4.500&&dx-dy<4.500});
  const add=(k,x,y)=>props.push({k,x,y,d:x+y});
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=at(x,y),r=R(),jx=x+.25+R()*.5,jy=y+.25+R()*.5,low=front(x,y);
    if(c==='grass'){if(r<.36&&!low)add(['tree1','tree2','cherry','pine','tree1'][R()*5|0],jx,jy);else if(r<.5)add('bush',jx,jy);else if(r<.74)add('flowers',jx,jy);else if(r<.78)add('rock',jx,jy)}
    else if(c==='beach'){if(r<.13&&!low)add('palm',jx,jy);else if(r<.17&&at(x+1,y)==='beach')add('umbrella',jx,jy);else if(r<.27)add('shell',jx,jy);else if(r<.33)add('star',jx,jy)}
    else if(c==='pave'){const roadE=at(x+1,y)==='road'||at(x,y+1)==='road';if((x*3+y*5)%7===0)add('lamp',x+(at(x+1,y)==='road'?.8:at(x-1,y)==='road'?.2:.5),y+(at(x,y+1)==='road'?.8:at(x,y-1)==='road'?.2:.5));else if((x*5+y*3)%17===0&&!roadE)add('bench',x+.5,y+.4)}}
  for(const p of P){add('post',p.x+.35,p.y+PLOT+.25);for(const[a,b]of[[.3,.3],[PLOT-.3,.3],[PLOT-.25,PLOT-.25]])if(R()<.8)add(R()<.5?'bush':'flowers',p.x+a,p.y+b)}
  const boats=[];for(let i=0;i<60&&boats.length<3;i++){const x=R()*W|0,y=R()*H|0;if(at(x,y)==='water'&&[[1,0],[0,1],[-1,0],[0,-1]].every(q=>at(x+q[0],y+q[1])==='water'))boats.push({x:x+.5,y:y+.5,p:R()*6})}
  const roads=[...road].map(k=>[k%W,Math.floor(k/W)]);
  /* the plaza is the pavement nearest the middle of town */
  const mx=P.reduce((s,p)=>s+p.x+2,0)/P.length,my=P.reduce((s,p)=>s+p.y+2,0)/P.length,free=[];for(let y=1;y<H-2;y++)for(let x=1;x<W-2;x++)if([0,1,2].every(j=>[0,1,2].every(i=>at(x+i,y+j)==='grass')))free.push([x+1.5,y+1.5]);
  const plaza=free.sort((a,b)=>Math.hypot(a[0]-mx,a[1]-my)-Math.hypot(b[0]-mx,b[1]-my))[0]||[mx,my];
  return{W,H,at,plots:P,roads,pave,props,boats,plaza,isRoad:(x,y)=>at(x,y)==='road',isPave:(x,y)=>at(x,y)==='pave'}}

const Town=(()=>{const cv=$('town'),cx=cv.getContext('2d');let w=0,h=0,d=1,M=null,ground=null,GB=null,spr={},houses=[],cars=[],folk=[],smoke=[],clouds=[],cam={x:0,y:0,z:.6},goal=null,active=false,festive=false,time=0,onTap=()=>{},night=null,birds=[],booted=false;
const GS=1.15,SS=1.7;
const spriteOf=async(o,scale=SS)=>{const[x,y,bw,bh]=o.b,i=await load(o.s,`${x} ${y} ${bw} ${bh}`,bw*scale,bh*scale),c=mk(bw*scale,bh*scale);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return{c,x,y,w:bw,h:bh,glow:o.glow}};
const wp=(x,y)=>[(x-y)*46,(x+y)*23];
function paintGround(){const[l]=wp(0,M.H),[r]=wp(M.W,0),b=wp(M.W,M.H)[1],pad=160;GB={x:l-pad,y:-pad,w:r-l+pad*2,h:b+pad*2};ground=mk(GB.w*GS,GB.h*GS);const x=ground.getContext('2d');x.scale(GS,GS);x.translate(-GB.x,-GB.y);x.lineJoin='round';
  const cells=(f,g=0)=>{const p=new Path2D;for(let j=0;j<M.H;j++)for(let i=0;i<M.W;i++)if(f(M.at(i,j),i,j)){const q=[wp(i-g,j-g),wp(i+1+g,j-g),wp(i+1+g,j+1+g),wp(i-g,j+1+g)];p.moveTo(...q[0]);p.lineTo(...q[1]);p.lineTo(...q[2]);p.lineTo(...q[3]);p.closePath()}return p};
  const st=(p,c,lw)=>{x.strokeStyle=c;x.lineWidth=lw;x.stroke(p)},fl=(p,c)=>{x.fillStyle=c;x.fill(p)};
  const land=cells(c=>c!=='water'),green=cells(c=>c!=='water'&&c!=='beach'),pave=cells(c=>c==='pave'||c==='road'),road=cells(c=>c==='road'),plots=cells(c=>c==='plot');
  st(land,'rgba(255,255,255,.22)',190);st(land,'rgba(255,255,255,.28)',120);st(land,'#F4FCFD',66);
  x.save();x.translate(0,13);st(land,'#D9AE72',44);x.restore();st(land,INK,48);st(land,'#FBE3B0',37);fl(land,'#FBE3B0');
  st(green,'#E8C98C',34);st(green,'#A6D49C',22);fl(green,'#BFE3AC');fl(cells((c,i,j)=>(c==='grass'||c==='plot')&&(i+j)%2),'rgba(255,255,255,.13)');
  st(pave,'#D3B694',9);fl(pave,'#FAEBD3');x.strokeStyle='rgba(190,150,110,.28)';x.lineWidth=2;x.stroke(cells(c=>c==='pave'));st(road,'#A08FA8',7);fl(road,'#CDC2D4');st(road,'#CDC2D4',1.5);
  x.strokeStyle='#FFFDF6';x.lineWidth=5;x.lineCap='round';x.setLineDash([15,15]);x.beginPath();for(const[i,j]of M.roads)for(const[a,b]of[[1,0],[0,1]])if(M.isRoad(i+a,j+b)){x.moveTo(...wp(i+.5,j+.5));x.lineTo(...wp(i+.5+a,j+.5+b))}x.stroke();x.setLineDash([]);
  for(const p of M.plots){const q=[wp(p.x+.12,p.y+.12),wp(p.x+PLOT-.12,p.y+.12),wp(p.x+PLOT-.12,p.y+PLOT-.12),wp(p.x+.12,p.y+PLOT-.12)],r=new Path2D(rpoly(q,22));st(r,'#93C58B',9);fl(r,'#D3EEBF');const a=[wp(p.x+1.55,p.y+PLOT+.05),wp(p.x+2.35,p.y+PLOT+.05),wp(p.x+2.35,p.y+2.6),wp(p.x+1.55,p.y+2.6)];fl(new Path2D(poly(a)),'#F6E3C4')}
  const[px,py]=wp(...M.plaza);x.save();x.translate(px,py);x.scale(1,.5);for(const[r,c]of[[104,'#D3B694'],[98,'#FAEBD3'],[70,'#F6DDBD'],[62,'#FAEBD3']]){x.fillStyle=c;x.beginPath();x.arc(0,0,r,0,7);x.fill()}x.restore()}
/* wander along road or pavement cells, never straight back unless it is a dead end */
const step=(o,ok)=>{const n=[[1,0],[0,1],[-1,0],[0,-1]].map((v,i)=>[v,i]).filter(([v,i])=>ok(o.cx+v[0],o.cy+v[1])),f=n.filter(q=>q[1]!==(o.dir+2)%4),L=f.length?f:n;o.px=o.cx;o.py=o.cy;o.pd=o.dir;if(!L.length)return;let q=L[Math.random()*L.length|0];const s=L.find(q=>q[1]===o.dir);if(s&&Math.random()<.55)q=s;o.dir=q[1];o.cx+=q[0][0];o.cy+=q[0][1]};
async function init(T){M=buildTown(T);paintGround();
  await Promise.all(Object.entries(PROP).map(async([k,o])=>{spr[k]=await spriteOf(o)}));
  M.props=M.props.filter(p=>Math.hypot(p.x-M.plaza[0],p.y-M.plaza[1])>1.9);
  const tint=['#F9AEBB','#8FD8D2','#FFDF7E','#C3B1F0','#BFE6F7'],nc=clamp(Math.round(M.roads.length/11),2,7);
  cars=await Promise.all(Array.from({length:nc},async(_,i)=>{const s=await Promise.all([0,1,2,3].map(q=>spriteOf(carArt(q,tones(tint[i%5])))));const c=M.roads[Math.floor((i+.3)*M.roads.length/nc)%M.roads.length];const o={s,cx:c[0],cy:c[1],dir:i%4,u:Math.random(),v:.85+Math.random()*.45,car:1};step(o,M.isRoad);return o}));
  const people=await Promise.all(WALKERS.map(f=>spriteOf({s:f()(0),b:[-100,-240,200,262]},.8)));
  if(M.pave.length)folk=people.map((s,i)=>{const c=M.pave[(i*17+5)%M.pave.length],o={s,cx:c[0],cy:c[1],dir:i%4,u:0,v:.32+i*.05,k:i%2?.36:.4,hop:0,voice:1.2+i*.12,wait:0};step(o,M.isPave);return o});
  clouds=Array.from({length:5},(_,i)=>({x:GB.x+(i+.5)*GB.w/5,y:GB.y+GB.h*(.1+((i*37)%80)/100),v:9+i*3,k:.8+(i%3)*.35}));birds=Array.from({length:3},(_,i)=>({a:i*2.1,r:300+i*150,v:.12+i*.03}));
  for(const p of M.plots){const def=T.houses.find(q=>q.id===p.houseId);if(!def)continue;const f=HOUSE[def.art]||HOUSE.cottage,c=tones(def.tint||'#FBB9C3'),b=[-240,-490,480,620],o={def,p,x:p.x+2,y:p.y+2};
    o.day=await spriteOf({s:f(c,0),b},1.3);o.lit=await spriteOf({s:f(c,1),b},1.3);
    const g=mk(o.day.c.width,o.day.c.height),x=g.getContext('2d');x.drawImage(o.day.c,0,0);x.globalCompositeOperation='saturation';x.fillStyle='#888';x.fillRect(0,0,g.width,g.height);x.globalCompositeOperation='source-over';x.fillStyle='rgba(208,200,212,.55)';x.fillRect(0,0,g.width,g.height);x.globalCompositeOperation='destination-in';x.drawImage(o.day.c,0,0);o.grey={...o.day,c:g};
    if(NEIGHBOR[def.neighbor]){o.nb={s:await spriteOf({s:NEIGHBOR[def.neighbor]()(0),b:[-110,-260,220,285]},.95),k:.55,hop:0,voice:{momo:.86,bear:.6,rabbit:1.35}[def.neighbor]||1,who:def}}
    const e=document.createElement('button');e.className='tag';e.onclick=()=>onTap(o.def);$('mapui').insertBefore(e,$('mapui').firstChild);o.tag=e;houses.push(o)}
  booted=true;sync()}
/* read the save and restyle every house from it */
function sync(){if(!booted)return;festive=Save.s.festival;let nextOne=null;for(const o of houses){const H=o.def,show=Save.visible(H),open=Save.unlocked(H),full=!H.soon&&Save.complete(H),p=Save.progress(H);o.show=show;o.state=H.soon?'soon':full?'complete':open?'available':'locked';o.prog=p;if(o.state==='available'&&!nextOne)nextOne=o;
    o.tag.hidden=!show;o.tag.className='tag '+({soon:'soon',locked:'lock',available:'go',complete:'ok'})[o.state];const u=H.unlock||{},prev=u.after&&Save.house(u.after);
    o.tag.innerHTML=o.state==='soon'?`${ICON.lock}Coming soon`:o.state==='locked'?(H.vip?`${ICON.crown}VIP house<small>Finish ${prev.name}</small>`:`${ICON.lock}${H.name}<small>Finish ${prev.name}${u.price?` or ${COIN} ${u.price}`:''}</small>`):o.state==='complete'?`${H.name}<small>${H.neighborName||''} lives here</small>`:`${H.name}<small>${p>0?Math.round(p*100)+'% restored':'Tap to restore'}</small>`;
    o.nb&&placeNb(o)}
  api.next=nextOne}
function placeNb(o){if(o.state!=='complete'){o.nb.on=false;return}if(o.nb.on&&o.nb.fest===festive)return;const n=o.nb;n.on=true;n.fest=festive;n.hop=0;n.wait=0;
  if(festive){const all=houses.filter(q=>q.state==='complete'&&q.nb),i=all.indexOf(o);n.still=[M.plaza[0]+(i-(all.length-1)/2)*.62,M.plaza[1]-(i-(all.length-1)/2)*.62]}
  else{n.still=null;const c=M.pave.slice().sort((a,b)=>Math.hypot(a[0]-o.x,a[1]-o.y-2.6)-Math.hypot(b[0]-o.x,b[1]-o.y-2.6))[0];if(c){Object.assign(n,{cx:c[0],cy:c[1],dir:0,u:0,v:.3,home:c});step(n,M.isPave)}else n.still=[o.x,o.y+2.2]}}
const clampCam=()=>{const m=Math.min(w,h);cam.z=clamp(cam.z,Math.max(.2,Math.min(w/GB.w,h/GB.h)*.95),1.5);const sx=Math.max(0,GB.w/2-w/cam.z*.3-120),sy=Math.max(0,GB.h/2-h/cam.z*.3-60);cam.x=clamp(cam.x,GB.x+GB.w/2-sx,GB.x+GB.w/2+sx);cam.y=clamp(cam.y,GB.y+GB.h/2-sy,GB.y+GB.h/2+sy)};
const toS=(x,y)=>[(x-cam.x)*cam.z+w/2,(y-cam.y)*cam.z+h/2],toW=(x,y)=>[(x-w/2)/cam.z+cam.x,(y-h/2)/cam.z+cam.y];
const centre=o=>{const p=wp(o.x,o.y);return[p[0],p[1]-70]};
const fit=()=>clamp(Math.min(w/640,h/760),.5,1.15);
const focus=(id,z,snap)=>{const o=houses.find(q=>q.def.id===id);if(!o)return;const c=centre(o);goal={x:c[0],y:c[1],z:z||fit()};vel=[0,0];if(snap){Object.assign(cam,goal);goal=null;clampCam()}};
let vel=[0,0];
const spr1=(s,X,Y,k=1,flip=1)=>{cx.save();cx.translate(X,Y);cx.scale(k*flip,k);cx.drawImage(s.c,s.x,s.y,s.w,s.h);cx.restore()};
const pos=o=>{if(o.still)return[o.still[0],o.still[1],o.dir||0];const u=o.u,side=o.car?.2:0,a=[o.px+.5,o.py+.5],b=[o.cx+.5,o.cy+.5],dir=[[1,0],[0,1],[-1,0],[0,-1]][o.dir],pr=[[1,0],[0,1],[-1,0],[0,-1]][o.pd],off=(v)=>[-v[1]*side,v[0]*side],p=off(pr),q=off(dir),t=Math.min(1,u*2.2);return[lerp(a[0],b[0],u)+lerp(p[0],q[0],t),lerp(a[1],b[1],u)+lerp(p[1],q[1],t),o.dir]};
function frame(now,dt){if(!active||!booted||!w)return;time+=dt;
  if(goal){const k=1-Math.exp(-dt*3.4);cam.x+=(goal.x-cam.x)*k;cam.y+=(goal.y-cam.y)*k;cam.z+=(goal.z-cam.z)*k;if(Math.hypot(goal.x-cam.x,goal.y-cam.y)<1&&Math.abs(goal.z-cam.z)<.004)goal=null}
  else if(!ps.size&&(Math.abs(vel[0])+Math.abs(vel[1])>4)){cam.x-=vel[0]*dt/cam.z;cam.y-=vel[1]*dt/cam.z;const f=Math.exp(-dt*4);vel[0]*=f;vel[1]*=f}
  clampCam();const z=cam.z*d;cx.setTransform(1,0,0,1,0,0);cx.fillStyle=festive?'#6E78BE':'#A5DAEA';cx.fillRect(0,0,cv.width,cv.height);cx.setTransform(z,0,0,z,cv.width/2-cam.x*z,cv.height/2-cam.y*z);
  /* drifting foam */
  cx.strokeStyle='rgba(255,255,255,.55)';cx.lineWidth=5;cx.lineCap='round';cx.beginPath();for(let i=0;i<46;i++){const X=GB.x-300+((i*397+time*7*(1+i%3))%(GB.w+600)),Y=GB.y-300+((i*211)%(GB.h+600)),l=26+i%4*10,q=Math.sin(time*.9+i)*3;cx.moveTo(X,Y+q);cx.quadraticCurveTo(X+l/2,Y-8+q,X+l,Y+q)}cx.stroke();
  cx.drawImage(ground,GB.x,GB.y,GB.w,GB.h);
  const[x0,y0]=toW(-90,-60),[x1,y1]=toW(w+90,h+190),L=[],see=(X,Y,r=0)=>X>x0-r&&X<x1+r&&Y>y0-r&&Y<y1+r;
  for(const b of M.boats){const p=wp(b.x+Math.sin(time*.13+b.p)*1.2,b.y);L.push([-50+b.y*.01,()=>spr1(spr.boat,p[0],p[1]+Math.sin(time*1.6+b.p)*4)])}
  for(const p of M.props){const q=wp(p.x,p.y);if(see(q[0],q[1]))L.push([p.d,()=>{spr1(spr[p.k],q[0],q[1]);if(festive&&p.k==='lamp')spr1(spr.lantern,q[0],q[1])}])}
  for(const o of houses){if(!o.show)continue;const q=wp(o.x,o.y);if(!see(q[0],q[1],300))continue;L.push([o.x+o.y+.4,()=>{const b=o.pulse>0?1+Math.sin(o.pulse*9)*.05*o.pulse:1;
      if(o.state==='complete'){spr1(o.lit,q[0],q[1],b)}else if(o.state==='available'){spr1(o.day,q[0],q[1],b);cx.globalAlpha=.7*(1-o.prog);spr1(o.grey,q[0],q[1],b);cx.globalAlpha=1}else spr1(o.grey,q[0],q[1],b);if(o.reveal>0){cx.globalAlpha=clamp(o.reveal,0,1);spr1(o.grey,q[0],q[1],b);cx.globalAlpha=1}}])}
  if(festive){const q=wp(...M.plaza);L.push([M.plaza[0]+M.plaza[1]-1.2,()=>spr1(spr.stage,q[0],q[1]-6)])}
  for(const o of[...cars,...folk,...houses.filter(q=>q.nb&&q.nb.on&&q.show).map(q=>q.nb)]){
    if(!o.still){if(o.wait>0)o.wait-=dt;else{o.u+=dt*o.v;if(o.u>=1){o.u-=1;const ok=o.car?M.isRoad:o.home?(x,y)=>M.isPave(x,y)&&Math.hypot(x-o.home[0],y-o.home[1])<6:M.isPave;step(o,ok);if(!o.car&&Math.random()<.12)o.wait=1.2+Math.random()*2}}}
    const[gx,gy,dir]=pos(o),q=wp(gx,gy);o.sx=q[0];o.sy=q[1];if(o.hop>0)o.hop-=dt;if(!see(q[0],q[1]))continue;
    if(o.car)L.push([gx+gy,()=>spr1(o.s[dir],q[0],q[1])]);else{const mv=o.still||o.wait>0?0:1,fest=o.still&&festive,j=o.hop>0?Math.abs(Math.sin(o.hop*8))*34:mv?Math.abs(Math.sin(time*7+o.v*20))*5:fest?Math.abs(Math.sin(time*3.2+gx))*12:0;
      L.push([gx+gy+(o.still?.3:0),()=>{cx.fillStyle='rgba(70,60,60,.2)';cx.beginPath();cx.ellipse(q[0],q[1],24*o.k*2,11*o.k*2,0,0,7);cx.fill();cx.save();cx.translate(q[0],q[1]-j-(fest?14:0));if(mv)cx.rotate(Math.sin(time*7+o.v*20)*.05);spr1(o.s,0,0,o.k,dir===1||dir===2?-1:1);cx.restore()}])}}
  L.sort((a,b)=>a[0]-b[0]);for(const q of L)q[1]();
  /* chimney smoke, music notes */
  for(const o of houses){if(o.pulse>0)o.pulse-=dt;if(o.reveal>0)o.reveal-=dt*.55;if(o.show&&o.state==='complete'&&Math.random()<dt*1.5&&!calm){const q=wp(o.x,o.y),n=o.def.neighbor==='rabbit';smoke.push({x:q[0]+(n?-10+Math.random()*30:o.def.art==='cottage'?75:-60),y:q[1]-(n?260:o.def.art==='cottage'?225:250),t:0,n,c:['#8E7CC9','#F28FA3','#3FA7A0'][Math.random()*3|0]})}}
  smoke=smoke.filter(p=>(p.t+=dt)<3);for(const p of smoke){const u=p.t/3;cx.globalAlpha=Math.sin(u*Math.PI)*.85;const X=p.x+Math.sin(p.t*2.2)*12+u*24,Y=p.y-u*110;if(p.n){cx.fillStyle=p.c;cx.font='800 38px system-ui,sans-serif';cx.fillText('♪',X,Y)}else{cx.fillStyle='#fff';cx.beginPath();cx.arc(X,Y,9+u*20,0,7);cx.fill()}}cx.globalAlpha=1;
  /* birds and clouds */
  cx.strokeStyle=INK;cx.lineWidth=5;for(const b of birds){const a=b.a+time*b.v,X=GB.x+GB.w/2+Math.cos(a)*b.r*1.6,Y=GB.y+GB.h/2-170+Math.sin(a)*b.r*.7,f=Math.sin(time*8+b.a)*9;for(const q of[INK,'#FFFDF6']){cx.strokeStyle=q;cx.lineWidth=q===INK?10:4.500;cx.beginPath();cx.moveTo(X-22,Y-f);cx.quadraticCurveTo(X-9,Y-12,X,Y);cx.quadraticCurveTo(X+9,Y-12,X+22,Y-f);cx.stroke()}}
  if(festive){cx.setTransform(1,0,0,1,0,0);cx.globalCompositeOperation='multiply';cx.fillStyle='#A9A4E0';cx.fillRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';cx.setTransform(z,0,0,z,cv.width/2-cam.x*z,cv.height/2-cam.y*z);
    const gl=(X,Y,r,al)=>{cx.globalAlpha=al;cx.drawImage(glowDot(),X-r,Y-r,r*2,r*2)};for(const p of M.props)if(p.k==='lamp'){const q=wp(p.x,p.y);if(see(q[0],q[1]))gl(q[0],q[1]-92,95+Math.sin(time*2+p.x)*6,.5)}for(const o of houses)if(o.show){const q=wp(o.x,o.y);gl(q[0],q[1]-70,o.state==='complete'?210:120,o.state==='complete'?.38:.2)}const q=wp(...M.plaza);gl(q[0],q[1]-20,200,.45);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
    if(!calm&&Math.random()<dt*api.fire){const X=w*(.12+Math.random()*.76),Y=h*(.1+Math.random()*.3);FX.firework(X,Y,.8+Math.random()*.6);if(api.fire>1)Snd.boom()}}
  for(const c of clouds){c.x+=c.v*dt;if(c.x>GB.x+GB.w+300)c.x=GB.x-300;cx.globalAlpha=festive?.35:.62;spr1(spr.cloud,c.x,c.y-120,c.k);cx.globalAlpha=1}
  /* fog wraps any house that is coming soon */
  for(const o of houses)if(o.show&&o.state==='soon'){const q=wp(o.x,o.y);for(let i=0;i<7;i++){cx.globalAlpha=.5+.14*Math.sin(time*.6+i);spr1(spr.cloud,q[0]+Math.sin(time*.22+i*1.9)*95+(i-3)*30,q[1]+30-i*46,.8+i%3*.22)}cx.globalAlpha=1}
  for(const o of houses)if(o.show){const q=wp(o.x,o.y),p=toS(q[0],q[1]-(o.state==='soon'?330:265)),k=clamp(cam.z*1.25,.62,1);o.tag.style.transform=`translate(-50%,-100%) translate(${p[0].toFixed(1)}px,${(p[1]+Math.sin(time*2+o.x)*3).toFixed(1)}px) scale(${k.toFixed(3)})`;o.tag.style.visibility=p[0]<-120||p[0]>w+120||p[1]<20||p[1]>h+100?'hidden':''}}
let gdot=null;const glowDot=()=>{if(gdot)return gdot;gdot=mk(128,128);const x=gdot.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,214,130,1)');g.addColorStop(.4,'rgba(255,190,110,.4)');g.addColorStop(1,'rgba(255,180,100,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return gdot};
/* ---- pan, pinch, wheel, tap ---- */
const ps=new Map;let moved=0,pinch=0;
const startPinch=()=>{const[a,b]=[...ps.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)};
cv.addEventListener('pointerdown',e=>{Snd.init();goal=null;vel=[0,0];try{cv.setPointerCapture(e.pointerId)}catch(_){}ps.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});if(ps.size===1)moved=0;if(ps.size===2){moved=99;startPinch()}cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,n=performance.now(),dt=Math.max(4,n-p.t);p.x=e.clientX;p.y=e.clientY;p.t=n;moved+=Math.abs(dx)+Math.abs(dy);
  if(ps.size===1){if(moved>6){cam.x-=dx/cam.z;cam.y-=dy/cam.z;const k=.35;vel[0]+=(dx/dt*1000-vel[0])*k;vel[1]+=(dy/dt*1000-vel[1])*k}}
  else if(ps.size===2){cam.x-=dx/2/cam.z;cam.y-=dy/2/cam.z;const[a,b]=[...ps.values()],D=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>10)zoomAt((a.x+b.x)/2,(a.y+b.y)/2,D/pinch);pinch=D}});
const end=e=>{const p=ps.get(e.pointerId);if(!p)return;ps.delete(e.pointerId);if(ps.size===2)startPinch();if(!ps.size){cv.classList.remove('drag');if(performance.now()-p.t>90)vel=[0,0];if(moved<=6&&e.type==='pointerup')tap(e.clientX,e.clientY)}};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('wheel',e=>{e.preventDefault();goal=null;zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)))},{passive:false});
function zoomAt(x,y,f){const a=toW(x,y);cam.z*=f;clampCam();const b=toW(x,y);cam.x+=a[0]-b[0];cam.y+=a[1]-b[1];clampCam()}
function tap(x,y){const[X,Y]=toW(x,y);for(const o of[...houses.filter(q=>q.nb&&q.nb.on).map(q=>q.nb),...folk])if(Math.abs(X-o.sx)<42&&Y<o.sy+14&&Y>o.sy-105){o.hop=.8;o.wait=1.4;Snd.mew(o.voice);const p=toS(o.sx,o.sy-110);FX.add({k:'heart',x:p[0],y:p[1],vx:0,vy:-60,drag:.3,life:1,s:10,col:'#F78FA2'});return}
  let best=null;for(const o of houses){if(!o.show)continue;const q=wp(o.x,o.y),X1=X-q[0],Y1=Y-q[1];if(Math.abs(X1)<165&&Y1<85-Math.abs(X1)*.45&&Y1>-255&&(!best||o.x+o.y>best.x+best.y))best=o}if(best){Snd.tap();onTap(best.def)}}
const api={init,sync,frame,focus,fire:.35,next:null,get booted(){return booted},get world(){return M},get cam(){return cam},houses:()=>houses.map(o=>({id:o.def.id,state:o.state,show:o.show,neighbour:!!(o.nb&&o.nb.on)})),
  show(on){active=on;if(on){api.resize();sync()}},resize(){w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio||1,2);cv.width=w*d;cv.height=h*d},set onTap(f){onTap=f},
  celebrate(id){const o=houses.find(q=>q.def.id===id);if(!o)return;o.reveal=1.3;o.pulse=1.4;if(o.nb)o.nb.hop=1.6;const q=wp(o.x,o.y),p=toS(q[0],q[1]-90),pts=Array.from({length:14},(_,i)=>[p[0]+Math.cos(i*.45)*70,p[1]+Math.sin(i*.45)*60]);FX.burst(pts,p[0],p[1]);FX.burst(pts,p[0],p[1])},
  plazaView(){const q=wp(...M.plaza);goal={x:q[0],y:q[1]-60,z:fit()*.95}},wide(){const q=wp(...M.plaza);goal={x:q[0],y:q[1]-40,z:Math.max(.3,fit()*.55)}}};
return api})();
