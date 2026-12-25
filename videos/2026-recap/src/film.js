// deterministic filming: node film.js id portrait|landscape
const L=require('./lib.js'),fs=require('fs');
const SHIM=()=>{const R={now:performance.now.bind(performance),D:Date,raf:window.requestAnimationFrame.bind(window),st:window.setTimeout.bind(window)};
 const base=R.D.now();let vt=0,man=false,last=R.now(),id=1,raf=[],tm=new Map();
 performance.now=()=>vt;const FD=class extends R.D{constructor(...a){if(a.length)super(...a);else super(base+vt)}static now(){return base+vt}};window.Date=FD;
 window.requestAnimationFrame=f=>{const i=id++;raf.push([i,f]);return i};window.cancelAnimationFrame=i=>{raf=raf.filter(r=>r[0]!==i)};
 const add=(f,d,a,rep)=>{const i=id++;d=Math.max(rep?4:0,+d||0);tm.set(i,{f:typeof f=='function'?f:()=>(0,eval)(f),t:vt+d,d,a,rep});return i};
 window.setTimeout=(f,d,...a)=>add(f,d,a,false);window.setInterval=(f,d,...a)=>add(f,d,a,true);window.clearTimeout=window.clearInterval=i=>tm.delete(i);
 window.requestIdleCallback=f=>add(()=>f({didTimeout:false,timeRemaining:()=>10}),1,[],false);
 const own=new WeakMap();
 function step(dt,anim){const end=vt+dt;for(let g=0;g<400;g++){let n=null,k=0;for(const [i,o] of tm)if(o.t<=end&&(!n||o.t<n.t)){n=o;k=i}if(!n)break;vt=Math.max(vt,n.t);if(n.rep)n.t=vt+n.d;else tm.delete(k);try{n.f(...n.a)}catch(e){console.error(e)}}
  vt=end;const q=raf;raf=[];for(const [,f] of q)try{f(vt)}catch(e){console.error(e)}
  if(anim)for(const a of document.getAnimations()){if(a.timeline!==document.timeline)continue;try{if(a.playState=='running'||a.pending&&!own.has(a)){const c=a.currentTime||0;a.pause();own.set(a,c)}
   if(own.has(a)&&a.playState!='finished'){const c=own.get(a)+dt*(a.playbackRate||1);own.set(a,c);const e=a.effect.getComputedTiming().endTime;if(c>=e){own.delete(a);a.finish()}else a.currentTime=c}}catch(e){}}}
 (function auto(){if(!man){const n=R.now();step(Math.min(50,n-last),false);last=n;R.raf(auto)}})();
 window.__man=()=>{man=true};window.__auto=()=>{man=false;last=R.now();(function auto(){if(!man){const n=R.now();step(Math.min(50,n-last),false);last=n;R.raf(auto)}})()};
 window.__hide=[];const hid=()=>{for(const re of window.__hide){const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())if(re.test(n.data)){let e=n.parentElement;while(e.parentElement&&e.parentElement!==document.body&&e.parentElement.textContent.trim().length<window.__hmax)e=e.parentElement;e.style.setProperty('visibility','hidden','important')}}};
 window.__fast=ms=>{for(let i=0;i<ms/50;i++)step(50,true)};
 window.__step=dt=>new Promise(r=>{step(dt,true);if(window.__hide.length)hid();const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
 // cursor
 window.__cur=(x,y,d,on)=>{let e=document.getElementById('__c');if(!e){e=document.createElement('div');e.id='__c';e.style.cssText='position:fixed;left:0;top:0;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.28);box-shadow:0 0 0 2px rgba(20,16,40,.55),0 4px 14px rgba(0,0,0,.4);z-index:2147483647;pointer-events:none';document.documentElement.appendChild(e)}e.style.display=on?'block':'none';e.style.transform=`translate(${x}px,${y}px) scale(${d?.68:1})`};
};
const R=require('./recipes.js');const T=JSON.parse(fs.readFileSync(L.W+'/titles.json'));
async function film(b,port,id,o){const land=o=='l',vp=land?{width:1280,height:720}:{width:540,height:960},dsf=land?1.5:2;const r=R[id];const slug=Object.keys(T).find(k=>k.startsWith(r.app||id));
 const out=`${L.W}/footage/${id}_${o}`;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const c=await b.newContext({viewport:vp,deviceScaleFactor:dsf,locale:r.locale||'en-US',timezoneId:'Asia/Hong_Kong'});await c.addInitScript(SHIM);await L.route(c);const p=await c.newPage();p.setDefaultTimeout(8000);const cdp=await c.newCDPSession(p);
 const log=[];p.on('pageerror',e=>log.push('PE '+e.message.slice(0,100)));let n=0,mx=vp.width/2,my=vp.height*.75,dn=false,cur=false;const marks={};
 const fr=async()=>{await p.evaluate(([x,y,d,on])=>{window.__cur(x,y,d,on);return window.__step(1000/30)},[mx,my,dn,cur]);
   const s=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:91,optimizeForSpeed:true});fs.writeFileSync(`${out}/${String(n++).padStart(4,'0')}.jpg`,Buffer.from(s.data,'base64'))};
 const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
 const pos=async t=>{if(Array.isArray(t))return[t[0]*vp.width,t[1]*vp.height];const l=p.locator(t).first();await l.scrollIntoViewIfNeeded().catch(()=>{});const bb=await l.boundingBox();if(!bb)throw Error('nobox '+t);return[bb.x+bb.width/2,bb.y+bb.height/2]};
 const X={p,vp,land,mark:m=>marks[m]=n,
  wait:ms=>p.waitForTimeout(ms),
  click:async(s,w=500)=>{await p.locator(s).first().evaluate(e=>e.click()).catch(e=>log.push('click '+s+' '+e.message.slice(0,60)));await p.waitForTimeout(w)},
  man:()=>p.evaluate(()=>window.__man()),auto:()=>p.evaluate(()=>window.__auto()),
  roll:async s=>{for(let i=0;i<s*30;i++)await fr()},
  move:async(t,s=.4)=>{cur=true;const [x,y]=await pos(t);const a=mx,d=my,N=Math.max(1,Math.round(s*30));for(let i=1;i<=N;i++){const k=ease(i/N);mx=a+(x-a)*k;my=d+(y-d)*k;await p.mouse.move(mx,my);await fr()}},
  tap:async(t,s=.4,hold=2)=>{await X.move(t,s);dn=true;await p.mouse.down();for(let i=0;i<hold;i++)await fr();await p.mouse.up();dn=false;await fr()},
  drag:async(a,z,s=.8)=>{await X.move(a,.3);dn=true;await p.mouse.down();await X.move(z,s);dn=false;await p.mouse.up();await fr()},
  key:async(k,s)=>{await p.keyboard.down(k);await X.roll(s);await p.keyboard.up(k)},
  scroll:async(to,s,sel)=>{const f=await p.evaluate(q=>q?document.querySelector(q).scrollTop:scrollY,sel);const N=Math.round(s*30);for(let i=1;i<=N;i++){await p.evaluate(([q,y])=>q?document.querySelector(q).scrollTop=y:window.scrollTo({top:y,behavior:'instant'}),[sel,f+(to-f)*ease(i/N)]);await fr()}},
  hide:()=>{cur=false},hideText:(s,m=260)=>p.evaluate(([s,m])=>{window.__hmax=m;window.__hide.push(new RegExp(s))},[s,m]),log:m=>log.push(m)};
 const t0=Date.now();try{await p.goto(`http://127.0.0.1:${port}/${slug}/`,{waitUntil:'load',timeout:60000});await p.addStyleTag({content:'html{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}'}).catch(()=>{});await p.waitForTimeout(r.load||2500);
  if(r.pre)await r.pre(X);await X.man();await r.go(X)}catch(e){log.push('ERR '+e.message.slice(0,160))}
 await c.close().catch(()=>{});fs.writeFileSync(out+'/marks.json',JSON.stringify(marks));console.log(id,o,n+'f',((Date.now()-t0)/1000).toFixed(0)+'s',log.slice(0,4).join(' ; '))}
(async()=>{const s=await L.serve(fs.realpathSync(L.W+'/art'));const jobs=[];const O=(process.argv[2]||'p').split('');const ids=process.argv.slice(3).length?process.argv.slice(3):Object.keys(R);for(const o of O)for(const i of ids)jobs.push([i,o]);
 async function w(){const b=await L.launch({dsf:O[0]=='l'&&O.length==1?1.5:2});while(jobs.length){const j=jobs.shift();await film(b,s.port,j[0],j[1])}await b.close()}
 await Promise.all([w(),w(),w(),w()]);s.close()})()
