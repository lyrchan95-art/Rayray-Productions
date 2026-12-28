// Plays each hotel without a screen: node test/play.js [hotel 0-3|all] [skill 0..1] [runs] [verbose]
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'../src/');
const [,,which='all',skill='.7',runs='1',verb='']=process.argv;
const nop=()=>{},snd=new Proxy({},{get:()=>nop});
const src=['1-base.js','2-plans.js','3-sim.js'].map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
const bot=`
const ui={rebuild:nop,chapter:nop,finished:nop,lift:nop,hire:id=>hire(id,random()<.5?0:1),memoOff:()=>{memoOn=null;memoT=70},memo:()=>{memoT=R(60,90);const m=pick(MEMO[S.era]),f=random()<.5?m[3]:m[5];if(f.c&&f.c!='?')S.cash=max(0,S.cash+f.c*price());if(f.r)rate(f.r);if(f.m)guests.forEach(g=>g.m+=f.m);if(f.e)staff.forEach(s=>s.e=clamp(s.e+f.e,0,100))}};
const spark=nop,confetti=nop,burst=nop,banner=nop,save=nop;
globalThis.run=(e,sk,verb)=>{S=fresh('x');S.cash=260*ERAS[e].m;demo=false;titleOn=false;load(e);let wait=0,last=0,chT=[],st={fail:0},dt=1/20,stuck=0;
 const think=()=>{ // one human-like choice of where to go
  const c=P.carry;const D=(x,z)=>hypot(x-P.x,z-P.z);
  if(H.open&&!ev){const r=rooms.find(r=>D(r.x,r.z)<5&&!r.f.every(Boolean));const pl=padsLeft();if(r&&goals().some(g=>g.k=='room'&&!g.ok)){const s=r.f.indexOf(0);if(S.cash>furnCost(s)*(pl.length?1.6:1))furnish(r,s,random()<.6?FOLK[S.era][0].love:floor(random()*3))}
   if(goals().some(g=>g.k=='decor'&&!g.ok)&&S.cash>decoCost(0)*(pl.length?2:1))for(let i=0;i<20;i++)if(place(0,P.x+R(-9,9),P.z+R(-9,9),0))break}
  if(c.length>=min(cap(),2+floor(random()*3))||c.length&&!(ST.some(s=>D(s.x,s.z)<2&&(s.ty=='bag'?wants.some(w=>w.ty=='bag'&&!w.by):demand(s.ty)>held(s.ty))))){const g=advise();if(g&&!g[3])return g}
  const g=goal;if(P.carry.length)return null;if(g&&!g[3])return g;
  if(!ev&&H.open){const p=piles.length&&piles.reduce((a,b)=>b.v>a.v?b:a);if(p)return[p.x,p.z];const need=goals().find(g=>!g.ok);if(need){const ty={bag:'bag',drink:'drink',wood:'wood',water:'water',star:'star'}[need.k];const s=ty&&ST.find(s=>s.ty==ty);if(s&&demand(ty))return[s.x,s.z]}}
  const tired=staff.find(s=>s.e<40&&s.st!='rest');if(tired)return[tired.x,tired.z];return null};
 let T=0,seen=0;while(T<60*200&&!H.done){T+=dt;t+=dt;wait-=dt;if(!tgt&&wait<0){const g=think();wait=mix(1.6,.35,sk)*R(.5,1.5);if(g){if(hypot(g[0]-P.x,g[1]-P.z)>1.1){tgt=route(P.x,P.z,g[0],g[1])}else if(random()<.2)tgt=route(P.x,P.z,P.x+R(-3,3),P.z+R(-3,3))}}
  if(S.era==1){const z=zoneAt(P.x,P.z);soft=!!(z&&z.q)&&!felt(P.x)&&(random()<.98?soft||sk>random()*1.1:false)}
  if(ev&&goal&&tgt&&random()<dt*2)tgt=null;
  movePlayer(dt,0,0,0);step(dt);floats=[];if(H.ch!=last){chT.push((T/60).toFixed(1));last=H.ch}if(!Number.isFinite(S.cash+H.rating)){console.log('NaN');break}
  if(verb&&floor(T/60)!=seen){seen=floor(T/60);console.log(seen,'ch',H.ch,'cash',floor(S.cash/E.m),'rat',H.rating.toFixed(2),'rooms',rooms.length,'g',guests.length,'q',queue.length,'left',padsLeft().map(p=>p[0]).join(','),goals().map(g=>g.k+' '+(+g.v).toFixed(1)+'/'+g.n).join(' '),'ga',GA.map(g=>floor(H.ga[g.id])).join('/'),'P',P.x.toFixed(0),P.z.toFixed(0),goal&&goal[2],staff.map(m=>m.job+floor(m.e)+m.st+(m.x|0)+','+(m.z|0)).join(' '),rooms.map(r=>(r.g?r.g.st:'-')+(r.dirty?'D':'')).join(','),queue.slice(0,1).map(q=>[q.x|0,q.z|0,q.path.length]+q.F.n),ev?'EV '+ev.done+'/'+ev.d.need:'',wants.length)}}
 return{done:!!H.done,min:+(T/60).toFixed(1),ch:chT.join(' '),rating:+H.rating.toFixed(2),cash:floor(S.cash/E.m),served:cnt('served'),happy:cnt('happy'),left:H.done?'':H.ch+': '+padsLeft().map(p=>p[0])+' '+goals().filter(g=>!g.ok).map(g=>g.k+' '+g.v+'/'+g.n)}};`;
const idleSrc=`
/* a player who opens the hotel, hires (or not) and then stands still for ten minutes: the rating must hold with staff */
globalThis.idle=()=>{for(let e=0;e<4;e++)for(const help of[0,1]){S=fresh('x');S.era=e;demo=false;titleOn=false;load(e);for(const p of L0.pads)if(!p[4])built[p[0]]=1;H.open=true;H.ch=1;load(e);S.cash=1e5;if(help)for(const j of['desk','bell','maid']){takeOn(j);step(1);step(1)}for(let i=0;i<12000;i++){t+=.05;step(.05);floats=[]}console.log(L0.id,help?'hired':'alone','rating',H.rating.toFixed(2),'served',cnt('served'))}};`;
const reachSrc=`
globalThis.reach=()=>{for(let e=0;e<4;e++){S=fresh('x');for(const full of[0,1]){load(e);if(full){for(const p of L0.pads){built[p[0]]=1;if(p[1]=='job')H.crew[p[0]]={i:0,e:100}}load(e)}else built.hall=1,load(e);const A=[];
 for(const p of L0.pads)if(full||p[4]==0)A.push([p[0],...padXZ(p)]);if(full){for(const k in L0.am)L0.am[k].seats.forEach((s,i)=>A.push([k+i,...s]));for(const k in L0.am)A.push([k+' till',...L0.am[k].till]);ST.forEach(s=>A.push([s.n,s.x,s.z]));GA.forEach(s=>A.push([s.n,s.x,s.z]));evSpots().length;L0.spots.forEach((s,i)=>A.push(['spot'+i,...s]));rooms.forEach(r=>A.push(['bed'+r.i,...r.bed],['door'+r.i,...r.door]));(L0.levers||[]).forEach(l=>A.push(['lever',...l]));A.push(['rest',L0.rest[0]+1.6,L0.rest[1]]);L0.desk.forEach(d=>A.push(['desk',...d]))}A.push(['ribbon',...L0.ribbon],['spawn',...L0.spawn]);
 for(const[n,x,z]of A){const p=route(L0.start[0],L0.start[1],x,z);const c=nearCell(x,z),d=hypot(cx(c)-x,cz(c)-z);if(!p||d>1.3)console.log(L0.id,full?'full':'start',n,x.toFixed(1),z.toFixed(1),p?'far '+d.toFixed(1):'NO ROUTE')}}}console.log('reach checked')};`;
new Function('matchMedia','snd','nop',src+bot+reachSrc+idleSrc)(()=>({matches:false}),snd,nop);
if(which=='idle'){globalThis.idle();process.exit()}
globalThis.reach();for(let r=0;r<+runs;r++)for(const e of which=='all'?[0,1,2,3]:[+which]) console.log(['riviera','kyoto','alexandria','cloudgate'][e],JSON.stringify(run(e,+skill,verb)));
