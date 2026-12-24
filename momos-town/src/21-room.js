/* ROOM ENGINE. Room.load(level) runs any level JSON: background + fixed decor + stickers. No level-specific code lives here.
   x,y  normalised (0-1) anchor in the room picture    z  paint order, higher = closer to the player
   on   the sticker this one rests on; it only reaches the tray once that one is placed */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let res=1; // raster scale, shared with 10-raster.js
const Room=(()=>{
let LEVEL=null,cb={},active=false,vw,vh,R=.4,ox=0,oy=0,slotPx=80,slots=[],roomImg,ready=false,finished=false,run=0,placedN=0,held=null,wt={s:1,y:0},safe={t:0,b:0},hinted=false,sort='mix',st={hints:0,misses:0,streak:0,best:0},idle=0,tip=null,thumbKeep=null;
let actors=[],byId={};const world=$('world');
const later=(fn,ms)=>{const r=run;setTimeout(()=>{if(r===run)fn()},ms)};
const say=t=>$('tip').textContent=t;

function makeActor(d){const A=ART[d.id],e=document.createElement('div');e.className='actor'+(A.pet?' cat':'');const inn=document.createElement('div');inn.className='in';
  const shade=document.createElement('canvas'),shadow=document.createElement('canvas'),main=document.createElement('canvas');main.className='main';e.append(shade,shadow,inn);inn.append(main);world.append(e);
  let glow=null;if(A.glow){glow=document.createElement('div');glow.className='glow';glow.style.animationDelay=-(actors.length*.7)+'s';world.append(glow)}
  return Object.assign({def:d,A,id:d.id,el:e,inn,shade,shadow,main,glow,z:-1},fresh())}
const fresh=()=>({state:'queue',slot:-1,x:0,y:0,k:1,vk:0,rot:0,vr:0,rx:0,ry:0,lift:0,peel:0,vp:0,edgeA:1,shadeA:0,sheen:0,q:0,vq:0,op:0,gx:0,gy:0,offY:0,mag:0,misses:0,hover:0,blink:false,fold:0,t:0,key:''});

function layout(){
  vw=innerWidth;vh=innerHeight;const pr=getComputedStyle($('probe'));safe={t:parseFloat(pr.paddingTop)||0,b:parseFloat(pr.paddingBottom)||0};
  const wide=vw>=680||vw>vh*1.2,cols=wide?8:4,rows=wide?1:2,tw=Math.min(vw,wide?900:520),gap=8,padX=20,head=44;
  slotPx=Math.min((tw-padX*2-gap*(cols-1))/cols,(vh*.29-head)/rows-gap,100);
  const slotW=(tw-padX*2-gap*(cols-1))/cols,th=head+rows*(slotPx+gap)+10+safe.b,tl=(vw-tw)/2,top=vh-th;
  Object.assign($('tray').style,{left:tl+'px',width:tw+'px',top:top+'px',height:th+4+'px'});
  slots.forEach((s,i)=>{const c=i%cols,r=i/cols|0,l=padX+c*(slotW+gap),t=head+r*(slotPx+gap);s.cx=tl+l+slotW/2;s.cy=top+t+slotPx/2;s.w=slotW;s.h=slotPx;Object.assign(s.el.style,{left:l-3.5+'px',top:t-3.5+'px',width:slotW+'px',height:slotPx+'px'})});
  const hd=safe.t+64,av=top-hd-4;R=Math.min(vw/990,av/1066);
  ox=vw/2-R*RW/2;oy=hd+Math.max(0,(av-R*RH)/2);
  const dpr=Math.min(devicePixelRatio||1,actors.length>20?2.5:3);res=R*dpr*1.12;
  for(const id of['roomGrey','room']){const rc=$(id);rc.width=Math.round(RW*R*dpr);rc.height=Math.round(RH*R*dpr);Object.assign(rc.style,{width:RW*R+'px',height:RH*R+'px',left:ox+'px',top:oy+'px'});rc.getContext('2d').drawImage(roomImg,0,0,rc.width,rc.height)}
  /* the storm-grey copy underneath; colour fades in on top as stickers land */
  const g=$('roomGrey'),gx=g.getContext('2d'),w=g.width,h=g.height;gx.globalCompositeOperation='saturation';gx.fillStyle='#888';gx.fillRect(0,0,w,h);gx.globalCompositeOperation='source-over';gx.fillStyle='rgba(226,220,222,.34)';gx.fillRect(0,0,w,h);gx.globalCompositeOperation='destination-in';gx.drawImage(roomImg,0,0,w,h);gx.globalCompositeOperation='source-over';
  for(const a of actors){raster(a);const w=a.w=a.bw*R,h=a.h=a.bh*R,m=SM*R;const sz=(c,mm)=>Object.assign(c.style,{width:w+mm*2+'px',height:h+mm*2+'px',left:-mm+'px',top:-mm+'px'});
    a.el.style.width=w+'px';a.el.style.height=h+'px';sz(a.main,0);sz(a.shadow,m);sz(a.shade,m);
    a.tx=ox+(a.def.x*RW+a.bx+a.bw/2)*R;a.ty=oy+(a.def.y*RH+a.by+a.bh/2)*R;a.tk=Math.min((slotW-6)/w,(slotPx-6)/h,a.A.tiny?2:1.55);
    if(a.glow){const q=a.A.glow,gs=q[2]*R;Object.assign(a.glow.style,{width:gs+'px',height:gs+'px',left:ox+(a.def.x*RW+q[0])*R-gs/2+'px',top:oy+(a.def.y*RH+q[1])*R-gs/2+'px'})}
    if(a.state==='placed'||a.state==='snap'){a.state='placed';a.x=a.tx;a.y=a.ty}else if(a.slot>=0){const s=slots[a.slot];Object.assign(a,fresh(),{state:'tray',slot:a.slot,misses:a.misses,x:s.cx,y:s.cy,k:a.tk,op:1});s.el.classList.remove('out');setZ(a,500+a.slot)}
    paint(a);apply(a)}
  slots.forEach(s=>s.a&&backing(s));
  const bt=safe.t+12;for(const[id,o]of[['home',{left:'14px'}],['mute',{right:'14px'}],['hint',{right:'66px'}]])Object.assign($(id).style,{top:bt+'px'},o);
  const bw=Math.min(170,vw-60-118-28);Object.assign($('bar').style,{width:bw+'px',left:(vw<460?70+(vw-70-118-bw)/2:vw/2-bw/2)+'px',top:bt+8+'px'});
  if(finished)showRoom()}

/* the pale print a sticker leaves on its backing sheet */
function backing(s){const a=s.a,c=s.cv;c.width=a.bmp.width;c.height=a.bmp.height;const x=c.getContext('2d');x.globalAlpha=.55;x.drawImage(tint(a.die,'#F1D3B8'),0,0);const w=a.w*a.tk,h=a.h*a.tk;Object.assign(c.style,{width:w+'px',height:h+'px',left:(s.w-w)/2+'px',top:(s.h-h)/2+'px'})}

function setZ(a,z){if(a.z!==z){a.z=z;a.el.style.zIndex=z}}
function apply(a){
  const L=a.lift,gx=a.gx*a.k,gy=a.gy*a.k,e=a.el.style;
  e.transform=`translate3d(${(a.x-a.w/2).toFixed(2)}px,${(a.y-a.h/2).toFixed(2)}px,0)`;e.opacity=a.op;
  const sq=clamp(a.q,-.3,.3),b=1+a.hover*.06;
  const rot=`rotate(${a.rot.toFixed(2)}deg)`,sc=`scale(${(a.k*b*(1+sq)).toFixed(4)},${(a.k*b*(1-sq)).toFixed(4)})`;
  a.inn.style.transform=L>.02?`translate(${gx.toFixed(1)}px,${gy.toFixed(1)}px) perspective(620px) rotateX(${a.rx.toFixed(2)}deg) rotateY(${a.ry.toFixed(2)}deg) ${rot} translate(${(-gx).toFixed(1)}px,${(-gy).toFixed(1)}px) ${sc}`:`${rot} ${sc}`;
  // resting: tight shadow. lifted: falls away, wider and softer
  const base=a.state==='placed'?(a.A.wall?.30*(1-a.edgeA):0):.34;
  a.shadow.style.opacity=(lerp(base,.30,clamp(L,0,1))).toFixed(3);
  a.shadow.style.transform=`translate(${(2+L*11).toFixed(1)}px,${(3+L*24).toFixed(1)}px) ${rot} scale(${(a.k*b*(1+L*.05)).toFixed(4)})`;
  a.shade.style.opacity=a.shadeA.toFixed(3)}

/* ---- tray: 8 fixed slots that refill, so there is nothing to scroll ---- */
const area=a=>a.bw*a.bh;
const queue=()=>{const q=actors.filter(q=>q.state==='queue'&&(!q.def.on||byId[q.def.on].state==='placed'));return sort==='big'?q.sort((a,b)=>area(b)-area(a)):sort==='small'?q.sort((a,b)=>area(a)-area(b)):q};
function refill(pop=true){let n=0;const Q=queue();for(const s of slots){if(s.a)continue;const a=Q.shift();if(!a)break;
    s.a=a;a.slot=slots.indexOf(s);a.state='tray';a.x=s.cx;a.y=s.cy;a.op=1;a.edgeA=1;a.rot=0;backing(s);s.el.classList.remove('out');s.el.classList.toggle('tiny',!!a.A.tiny);setZ(a,500+a.slot);
    if(pop){a.k=.01;a.vk=0;a.pop=n++*.055}else a.k=a.tk;paint(a);apply(a)}}
const SORTS={mix:'Mixed',big:'Big first',small:'Small first'};
function setSort(m,again=true){sort=SORTS[m]?m:'mix';$('sort').textContent=SORTS[sort];if(!again||held||!ready||finished)return;clearHint();
  for(const s of slots)if(s.a){const a=s.a;if(a.state!=='tray')continue;const m=a.misses;Object.assign(a,fresh());a.misses=m;apply(a);s.a=null}Snd.tap();refill()}

/* ---- input. One pointer owns the drag; everything else is ignored ---- */
let ptr={x:0,y:0,id:null,vx:0,vy:0,lt:0};
function pick(x,y){let best=null,bd=1e9;for(const s of slots){if(!s.a)continue;const a=s.a;if(a.state!=='tray'&&a.state!=='return')continue;
    const dx=Math.abs(x-s.cx),dy=Math.abs(y-s.cy);if(dx<=s.w/2+5&&dy<=s.h/2+5&&dx+dy<bd){bd=dx+dy;best=a}}return best}
function drawGhost(a){const g=$('ghost'),m=a.guide;g.width=m.width;g.height=m.height;g.getContext('2d').drawImage(m,0,0);Object.assign(g.style,{width:a.w+'px',height:a.h+'px',left:a.tx-a.w/2+'px',top:a.ty-a.h/2+'px'})}
function down(e){if(!active||!ready||e.target.closest('button,.veil'))return;Snd.init();e.preventDefault();idle=0;
  if(held||(e.button||0)!==0)return;const a=!finished&&pick(e.clientX,e.clientY);
  if(!a){poke(e.clientX,e.clientY);return}
  clearHint();try{document.documentElement.setPointerCapture(e.pointerId)}catch(_){}
  held=a;ptr={x:e.clientX,y:e.clientY,id:e.pointerId,vx:0,vy:0,lt:performance.now()};
  // remember exactly where on the sticker the finger landed
  a.gx=clamp((ptr.x-a.x)/a.k,-a.w*.46,a.w*.46);a.gy=clamp((ptr.y-a.y)/a.k,-a.h*.46,a.h*.46);
  a.offGoal=e.pointerType==='touch'?-38:-10;a.offY=0;a.mag=0;a.state='held';a.t=0;a.hover=0;a.fold=a.gx>0?1:0;a.vp=8.5*(a.A.stiff||1);a.vk=2.2;a.sheen=0;setZ(a,1000);
  slots[a.slot].el.classList.add('out');document.body.style.cursor='grabbing';
  drawGhost(a);a.guideA=0;
  $('hand').style.opacity=0;hinted=true;Snd.peel();buzz(6)}
function move(e){if(!active)return;
  if(held&&e.pointerId===ptr.id){e.preventDefault();const n=performance.now(),dt=Math.max(4,n-ptr.lt);const vx=(e.clientX-ptr.x)/dt*1000,vy=(e.clientY-ptr.y)/dt*1000,k=1-Math.exp(-dt/45);ptr.vx+=(vx-ptr.vx)*k;ptr.vy+=(vy-ptr.vy)*k;ptr.x=e.clientX;ptr.y=e.clientY;ptr.lt=n;follow(held);apply(held)}
  else if(!held&&ready&&e.pointerType==='mouse'){const a=!finished&&pick(e.clientX,e.clientY);for(const q of actors)q.over=q===a;document.body.style.cursor=a?'grab':''}}
/* sticker centre with no smoothing at all: finger and paper stay glued */
function follow(a){a.cx=ptr.x-a.gx*a.k;a.cy=ptr.y-a.gy*a.k+a.offY;a.x=a.cx+(a.tx-a.cx)*a.mag;a.y=a.cy+(a.ty-a.cy)*a.mag}
/* tiny stickers must land closer, but never closer than a fingertip can manage */
const tol=a=>Math.max(20,((LEVEL.tolerance||.08)*(a.A.tiny?.7:1)+Math.min(.02,a.bw*a.bh/9e6))*RW*R);
function up(e){if(!active)return;Snd.init();if(!held||e.pointerId!==ptr.id)return;const a=held;ptr.x=e.clientX;ptr.y=e.clientY;follow(a);release(a,Math.hypot(a.cx-a.tx,a.cy-a.ty)<=tol(a))}
function cancel(e){if(held&&(!e||e.pointerId===undefined||e.pointerId===ptr.id))release(held,false,true)}
function release(a,ok,quiet){
  held=null;idle=0;document.body.style.cursor='';$('ghost').style.opacity=0;
  // bake the grab-point pivot into the position so nothing jumps
  const t=a.rot*Math.PI/180,gx=a.gx*a.k,gy=a.gy*a.k;a.x+=gx-(gx*Math.cos(t)-gy*Math.sin(t));a.y+=gy-(gx*Math.sin(t)+gy*Math.cos(t));a.gx=a.gy=0;
  a.from={x:a.x,y:a.y,k:a.k,rot:a.rot,rx:a.rx,ry:a.ry,lift:a.lift,peel:a.peel};a.t=0;
  if(ok){a.state='snap';a.dur=clamp(.085+Math.hypot(a.x-a.tx,a.y-a.ty)*.0022,.085,.17)}
  else{a.state='return';const s=slots[a.slot],d=Math.hypot(a.x-s.cx,a.y-s.cy);a.dur=clamp(.26+d*.0005,.26,.52);if(!quiet&&a.cy<$('tray').offsetTop-10){a.misses++;st.misses++;st.streak=0;cb.stats&&cb.stats(st)}if(d>30)Snd.back()}}

function impact(a){
  a.state='placed';a.x=a.tx;a.y=a.ty;a.k=1;a.rot=a.rx=a.ry=a.lift=a.peel=a.vp=0;setZ(a,a.def.z);a.el.classList.add('placed');a.q=.085;a.vq=1.1;a.t=0;a.sheen=.001;
  const s=slots[a.slot];s.a=null;a.slot=-1;s.el.classList.remove('out','tiny');placedN++;st.streak++;st.best=Math.max(st.best,st.streak);
  FX.burst(a.edge.map(p=>[ox+(a.def.x*RW+p[0])*R,oy+(a.def.y*RH+p[1])*R]),a.x,a.y);
  Snd.pop(st.streak);Snd.sparkle(st.streak);if(a.A.pet)Snd.mew(a.A.voice);buzz(14);if(st.streak>=3)combo(a);
  for(const b of actors)if(b!==a&&b.state==='placed'){const d=Math.hypot(b.x-a.x,b.y-a.y)/(260*R);if(d<1)b.vq+=(1-d)*.55}   // neighbours feel the press
  if(a.glow)a.glow.classList.add('on');
  progress();cb.place&&cb.place(a.id);if(placedN===1)say('Lovely. Keep going');else if(placedN===3)say('Any order you like');
  const left=actors.length-placedN;if(left<=5&&left>0)say(left===1?'Last one':left+' to go');
  if(!left)later(finish,520);else later(()=>refill(),230)}
function combo(a){const c=$('combo');c.textContent='×'+st.streak;c.style.left=clamp(a.x,40,vw-40)+'px';c.style.top=Math.max(safe.t+80,a.y-a.h/2-14)+'px';c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}
function progress(){const p=actors.length?placedN/actors.length:0;$('fill').style.width=p*100+'%';const b=$('bar');b.setAttribute('aria-valuenow',placedN);b.setAttribute('aria-valuemax',actors.length);const warm=placedN===actors.length?1:.1+.75*p;$('room').style.opacity=warm;$('bg').style.opacity=warm}
/* tap anything already placed: it squishes */
function poke(px,py){const cx=vw/2,cy=vh/2,x=(px-cx)/wt.s+cx,y=(py-cy-wt.y)/wt.s+cy;let best=null;for(const a of actors)if(a.state==='placed'&&a.mask((x-ox)/R-a.def.x*RW,(y-oy)/R-a.def.y*RH)&&(!best||a.z>best.z))best=a;
  if(best){best.vq+=2.4;if(best.A.pet){Snd.mew(best.A.voice);FX.add({k:'heart',x:px,y:py-14,vx:0,vy:-70,drag:.3,life:.9,s:9,col:'#F78FA2'})}else Snd.boing()}}

/* ---- hints: ten idle seconds gives one for free; the button counts against the bonus ---- */
function clearHint(){if(tip){$('ghost').style.opacity=0;slots.forEach(s=>s.el.classList.remove('nudge'));tip=null}}
function hint(asked){if(!ready||finished||held)return false;const c=slots.filter(s=>s.a&&s.a.state==='tray').map(s=>s.a);if(!c.length)return false;clearHint();
  const a=asked?c.sort((p,q)=>q.misses-p.misses)[0]:c[Math.random()*c.length|0];tip={a,t:0};drawGhost(a);slots[a.slot].el.classList.add('nudge');idle=0;hinted=true;if(asked){st.hints++;Snd.hint();cb.stats&&cb.stats(st)}return true}

/* ---- main loop ---- */
const spring=(x,v,g,k,c,dt)=>{v+=((g-x)*k-v*c)*dt;return[x+v*dt,v]};
let idleT=0;
function frame(now,dt){if(!active||!ready)return;
  for(const a of actors){const s=a.state;if(s==='queue')continue;
    if(s==='tray'){if(a.pop>0){a.pop-=dt;continue}
      const h=a.over?1:0;if(Math.abs(a.k-a.tk)>.0008||Math.abs(a.vk)>.002||Math.abs(a.hover-h)>.004||Math.abs(a.q)+Math.abs(a.vq)>.003||a.dirty){for(let i=0;i<2;i++){[a.k,a.vk]=spring(a.k,a.vk,a.tk,420,24,dt/2);[a.q,a.vq]=spring(a.q,a.vq,0,480,17,dt/2)}a.hover+=(h-a.hover)*(1-Math.exp(-dt*18));a.rot=a.hover*-3;a.dirty=0;apply(a)}}
    else if(s==='held'){
      if(now-ptr.lt>30){const f=Math.exp(-dt*11);ptr.vx*=f;ptr.vy*=f}
      a.t+=dt;const ez=1-Math.exp(-dt*17),m=calm?.35:1;
      for(let i=0;i<2;i++){[a.k,a.vk]=spring(a.k,a.vk,1.1,520,30,dt/2);[a.rot,a.vr]=spring(a.rot,a.vr,clamp(ptr.vx*.0125,-15,15)*m*(1-a.mag*.7),230,17,dt/2);
        [a.peel,a.vp]=spring(a.peel,a.vp,clamp(.105+Math.hypot(ptr.vx,ptr.vy)*.00006,0,.19)*(1-a.mag*1.6)*(a.A.stiff||1),210,17,dt/2)}
      a.lift+=(1-a.lift)*ez;a.offY+=(a.offGoal-a.offY)*ez;a.ry+=(clamp(ptr.vx*.014,-20,20)*m-a.ry)*ez;a.rx+=(clamp(-ptr.vy*.014,-20,20)*m-a.rx)*ez;
      a.cx=ptr.x-a.gx*a.k;a.cy=ptr.y-a.gy*a.k+a.offY;const d=Math.hypot(a.cx-a.tx,a.cy-a.ty),T=tol(a),inside=d<=T;
      if(inside&&!a.inside){Snd.near();buzz(4)}a.inside=inside;
      a.mag+=((inside?.42:0)-a.mag)*(1-Math.exp(-dt*15));follow(a);
      const near=clamp(1-(d-T)/(T*(a.A.tiny?1:1.9)),0,1),want=Math.max(near*.95,a.misses?.5:0,placedN===0&&a.t>.15?.5:0);a.guideA+=(want-a.guideA)*(1-Math.exp(-dt*13));$('ghost').style.opacity=a.guideA.toFixed(3);
      paint(a);apply(a)}
    else if(s==='snap'){a.t+=dt/a.dur;const u=Math.min(1,a.t),e=u**2.1,F=a.from;  // accelerates in, like a magnet
      a.x=lerp(F.x,a.tx,e);a.y=lerp(F.y,a.ty,e);a.k=lerp(F.k,1,e);a.rot=lerp(F.rot,0,e);a.rx=lerp(F.rx,0,e);a.ry=lerp(F.ry,0,e);a.lift=lerp(F.lift,0,e);a.peel=lerp(F.peel,0,u);if(u>=1)impact(a);paint(a);apply(a)}
    else if(s==='return'){a.t+=dt/a.dur;const u=Math.min(1,a.t),e=u<.5?4*u**3:1-(-2*u+2)**3/2,F=a.from,S=slots[a.slot];
      a.x=lerp(F.x,S.cx,e);a.y=lerp(F.y,S.cy,e)-Math.sin(u*Math.PI)*26;a.k=lerp(F.k,a.tk,e);a.rot=lerp(F.rot,0,e)+Math.sin(u*Math.PI*2)*5;a.rx=lerp(F.rx,0,u);a.ry=lerp(F.ry,0,u);a.lift=lerp(F.lift,0,e);a.peel=lerp(F.peel,0,u);
      if(u>=1){a.state='tray';a.lift=a.rot=a.rx=a.ry=a.peel=a.vp=0;a.k=a.tk;a.vk=0;a.q=.05;a.vq=.9;a.dirty=1;slots[a.slot].el.classList.remove('out');setZ(a,500+a.slot);Snd.land()}paint(a);apply(a)}
    else if(s==='placed'){const mv=Math.abs(a.q)+Math.abs(a.vq)>.003;if(mv)for(let i=0;i<2;i++)[a.q,a.vq]=spring(a.q,a.vq,0,560,15,dt/2);else a.q=a.vq=0;
      if(a.t<1){a.t+=dt;a.edgeA=clamp(1-(a.t-.16)/.34,0,1);a.shadeA=clamp(a.t/.14,0,1);a.sheen=clamp((a.t-.04)/.5,0,1);paint(a);apply(a)}else if(mv||a.dirty){a.dirty=0;apply(a)}}
  }
  if(!finished&&!held){idle+=dt;if(!tip&&idle>10)hint(false)}
  if(tip){tip.t+=dt;if(tip.t>3.6||tip.a.state!=='tray')clearHint();else $('ghost').style.opacity=(Math.sin(Math.min(1,tip.t/3.6)*Math.PI*3)**2*.95).toFixed(3)}
  handHint(now);if(finished)alive(dt)}

/* a paw shows the very first move, then never again */
function handHint(now){const h=$('hand');if(hinted||!slots[0].a){h.style.opacity=0;return}const s=slots[0],a=s.a,t=(now/1000)%2.8,u=clamp((t-.5)/1.3,0,1),e=u<.5?2*u*u:1-(-2*u+2)**2/2;
  h.style.opacity=t<.25?t*4:t>2.3?Math.max(0,1-(t-2.3)*4):1;h.style.transform=`translate(${lerp(s.cx,a.tx,e)}px,${lerp(s.cy+8,a.ty,e)}px) scale(${t>.3&&t<2?.88:1})`}

/* finished room: things glint, sleepers snore */
function alive(dt){idleT+=dt;if(calm)return;const at=(ux,uy)=>{const x=ox+ux*R,y=oy+uy*R;return[(x-vw/2)*wt.s+vw/2,(y-vh/2)*wt.s+vh/2+wt.y]};
  if(Math.random()<dt*2.6){const a=actors[Math.random()*actors.length|0],p=a.edge[Math.random()*a.edge.length|0];if(p){const q=at(a.def.x*RW+p[0],a.def.y*RH+p[1]);FX.add({k:'glint',x:q[0],y:q[1],vx:0,vy:0,life:.7,s:11})}}
  if(idleT>1.5){idleT=0;for(const a of actors)if(a.A.snore){const q=at(a.def.x*RW-30,a.def.y*RH-86);FX.add({k:'z',x:q[0],y:q[1],vx:-7,vy:-24,drag:1,life:2,s:15,rot:0,vr:0})}}}
(function blink(){setTimeout(()=>{if(active&&!document.hidden){const c=actors.filter(a=>a.imgBlink&&(a.state==='placed'||a.state==='tray')),a=c[Math.random()*c.length|0];if(a){a.blink=true;paint(a);setTimeout(()=>{if(!a.bmp)return;a.blink=false;paint(a)},150)}}blink()},900+Math.random()*1500)})();

function showRoom(){const bottom=214+safe.b,s=clamp(Math.min(vw/(966*R),(vh-bottom-safe.t-20)/(1066*R)),.6,1.5),cy=oy+R*RH/2;wt={s,y:(safe.t+vh-bottom)/2-vh/2-(cy-vh/2)*s};
  world.classList.add('glide');world.style.transform=`translateY(${wt.y}px) scale(${s})`;$('done').style.top=Math.min(vh-bottom+4,(safe.t+vh-bottom)/2+R*RH*s/2+10)+'px'}
const chrome=on=>{document.querySelectorAll('.play').forEach(e=>e.classList.toggle('off',!on));$('tray').classList.toggle('off',!on)};
function finish(){finished=true;clearHint();chrome(false);Snd.done();buzz([20,60,20,60,40]);cb.finish&&cb.finish({...st});
  later(showRoom,300);later(()=>FX.rain(),250);actors.slice().sort((a,b)=>a.def.x-b.def.x).forEach((a,i)=>later(()=>a.vq+=1.5,350+i*45));later(()=>$('done').classList.remove('off'),1300)}

function unload(){run++;active=ready=finished=false;held=null;tip=null;placedN=0;for(const a of actors){a.el.remove();a.glow&&a.glow.remove();for(const c of[a.main,a.shade,a.shadow,a.bmp,a.bmpBlink,a.die,a.back,a.guide])if(c)c.width=c.height=0;a.bmp=a.bmpBlink=null}actors=[];byId={};
  slots.forEach(s=>{s.a=null;s.el.classList.remove('out','tiny','nudge')});$('ghost').style.opacity=0;$('hand').style.opacity=0;$('done').classList.add('off');world.classList.remove('glide');world.style.transform='';wt={s:1,y:0};document.body.style.cursor=''}

const srcImg=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('missing art: '+u));i.src=u});
const artImg=(A,c=0)=>A.src?srcImg(A.src):load(A.art(c));
/* load(level,{placed,hints,misses,first,onload},{place,finish,stats}) */
async function open(level,o,callbacks){unload();const me=run;LEVEL=level;cb=callbacks||{};st={hints:o.hints||0,misses:o.misses||0,streak:0,best:0};hinted=!o.first;idle=0;
  if(!slots.length)for(let i=0;i<8;i++){const e=document.createElement('div'),c=document.createElement('canvas');e.className='slot';e.append(c);$('tray').append(e);slots.push({el:e,cv:c,a:null})}
  const B=level.background,back=B.src?await srcImg(B.src):null;
  const fixed=(level.fixed||[]).slice().sort((a,b)=>(a.z||0)-(b.z||0));let inner=back?'':roomArt(B);const late=[];
  for(const f of fixed){const A=ART[f.id];if(!A)continue;if(A.src||back)late.push([f,A]);else inner+=G(`translate(${f.x*RW} ${f.y*RH})`,(A.shade?A.shade():'')+A.art(0))}
  const first=back||await load(inner,`0 0 ${RW} ${RH}`,RW,RH);
  if(late.length){const c=mk(RW*1.5,RH*1.5),x=c.getContext('2d');x.scale(1.5,1.5);x.drawImage(first,0,0,RW,RH);for(const[f,A]of late)x.drawImage(await artImg(A),f.x*RW-HB,f.y*RH-HB,BOX,BOX);roomImg=c}else roomImg=first;
  let n=0;const list=level.stickers.filter(d=>ART[d.id]||console.warn('unknown sticker '+d.id));
  for(const d of list){if(me!==run)return false;const a=makeActor(d),A=a.A;actors.push(a);byId[d.id]=a;
    [a.img,a.imgBlink,a.imgShade]=await Promise.all([artImg(A),!A.src&&A.art.length?artImg(A,1):null,A.shade?load(A.shade()):null]);if(me!==run)return false;measure(a);o.onload&&o.onload(++n/list.length);if(n%4===0)await new Promise(r=>setTimeout(r))}
  for(const d of list)if(d.on&&!byId[d.on])d.on=undefined;
  const was=new Set(o.placed||[]);for(const a of actors)if(was.has(a.id)){Object.assign(a,{state:'placed',op:1,edgeA:0,shadeA:1,t:1});a.el.classList.add('placed');setZ(a,a.def.z);a.glow&&a.glow.classList.add('on');placedN++}
  setSort(o.sort||'mix',false);layout();active=ready=true;chrome(true);progress();say(placedN?'Welcome back':'Peel a sticker and find its spot');
  if(placedN&&placedN===actors.length)later(finish,300);else later(()=>refill(),o.first?200:420);return true}

/* ---- photo ---- */
function photo(o){const W=1080,H=1350,c=mk(W,H),x=c.getContext('2d');x.fillStyle='#FFFDF7';x.fillRect(0,0,W,H);
  const m=54,iw=W-m*2,ih=1088;x.fillStyle=o.tint;x.fillRect(22,22,W-44,H-44);x.fillStyle='#FFFDF7';x.fillRect(34,34,W-68,H-68);x.save();x.beginPath();x.rect(m,m,iw,ih);x.clip();x.fillStyle=LEVEL.page||'#FFF0D8';x.fillRect(m,m,iw,ih);
  const s=.962,X=m+(iw-RW*s)/2,Y=m+(ih-RH*s)/2+6;x.drawImage(roomImg,X,Y,RW*s,RH*s);
  for(const a of actors.slice().sort((p,q)=>p.def.z-q.def.z)){const dx=X+(a.def.x*RW-HB)*s,dy=Y+(a.def.y*RH-HB)*s;
    if(a.imgShade)x.drawImage(a.imgShade,dx,dy,BOX*s,BOX*s);else{x.globalAlpha=.28;x.drawImage(a.shadow,X+(a.def.x*RW+a.bx-SM+5)*s,Y+(a.def.y*RH+a.by-SM+8)*s,(a.bw+SM*2)*s,(a.bh+SM*2)*s);x.globalAlpha=1}
    x.drawImage(a.img,dx,dy,BOX*s,BOX*s)}
  for(const a of actors)if(a.A.glow){const q=a.A.glow,gx=X+(a.def.x*RW+q[0])*s,gy=Y+(a.def.y*RH+q[1])*s,r=q[2]/2*s,g=x.createRadialGradient(gx,gy,0,gx,gy,r);g.addColorStop(0,'rgba(255,226,140,.55)');g.addColorStop(.45,'rgba(255,214,130,.2)');g.addColorStop(1,'rgba(255,214,130,0)');x.fillStyle=g;x.fillRect(gx-r,gy-r,r*2,r*2)}x.restore();
  x.strokeStyle='#EBD3BC';x.lineWidth=3;x.strokeRect(m,m,iw,ih);
  x.fillStyle=INK;x.textAlign='center';x.font=`800 54px ${FONT}`;x.fillText(LEVEL.title+'  '+(LEVEL.zh||''),W/2,1230);x.font=`600 30px ${FONT}`;x.fillStyle='#A27C64';x.fillText("Momo's Town · "+new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}),W/2,1284);return c}

const o={passive:false};
addEventListener('pointerdown',down,o);addEventListener('pointermove',move,o);addEventListener('pointerup',up,o);addEventListener('pointercancel',cancel);
document.documentElement.addEventListener('lostpointercapture',e=>{if(held&&e.pointerId===ptr.id)setTimeout(()=>{if(held&&e.pointerId===ptr.id)cancel(e)},0)});
addEventListener('blur',()=>cancel());document.addEventListener('visibilitychange',()=>document.hidden&&cancel());
return{open,unload,frame,hint:()=>hint(true),photo,cycleSort(){const k=Object.keys(SORTS),n=k[(k.indexOf(sort)+1)%3];setSort(n);return n},resize(){if(!ready)return;cancel();layout()},cancel,
  get active(){return active},get ready(){return ready},get finished(){return finished},
  /* test hook: where each sticker is and where it belongs, in screen pixels */
  probe:()=>actors.map(a=>({id:a.id,state:a.state,x:a.x,y:a.y,tx:a.tx,ty:a.ty,tiny:!!a.A.tiny})),stats:()=>({...st})}})();
