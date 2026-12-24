/* GAME FLOW. Screens, sheets, rewards. The save decides what happens next; nothing is remembered only in memory. */
const FONT='ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","Arial Rounded MT Bold",Nunito,Quicksand,system-ui,sans-serif';
const HOUSES=DATA.town.houses,houseOf=r=>HOUSES.find(h=>h.rooms.includes(r)),wait=ms=>new Promise(r=>setTimeout(r,ms));
const on=(id,f)=>$(id).onclick=()=>{Snd.init();f()},off=(id,v=true)=>$(id).classList.toggle('off',v);
let cur=null,busy=false,shot=null,shotName='';
const svg=(s,vb='0 0 600 450')=>`<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`;
/* tight icon for any sticker: measure the drawing once, then crop to it */
const icons={};function icon(id){if(icons[id])return icons[id];const A=ART[id];if(!A)return'';if(A.src)return icons[id]=`<img src="${A.src}" alt="" style="width:100%">`;const t=document.createElementNS('http://www.w3.org/2000/svg','svg');t.style.cssText='position:absolute;visibility:hidden';t.innerHTML=`<g>${A.art(0)}</g>`;document.body.append(t);const b=t.firstChild.getBBox();t.remove();const m=Math.max(b.width,b.height)+16;return icons[id]=svg(A.art(0),`${b.x+b.width/2-m/2} ${b.y+b.height/2-m/2} ${m} ${m}`)}
const pawI=(n)=>`<span class="paws" role="img" aria-label="${n} of 3 paws">${[0,1,2].map(i=>`<svg viewBox="-20 -22 40 40">${paw(0,0,1,i<n?'#F0768D':'#E3D6CE')}</svg>`).join('')}</span>`;
function toast(t){const e=$('toast');e.textContent=t;off('toast',false);clearTimeout(toast.t);toast.t=setTimeout(()=>off('toast'),2600)}
let shownCoins=0;function coins(anim){const to=Save.s.coins,e=$('coinN');if(!anim||calm){shownCoins=to;e.textContent=to;return}const from=shownCoins,t0=performance.now();shownCoins=to;let last=0;(function f(n){const u=Math.min(1,(n-t0)/900);e.textContent=Math.round(from+(to-from)*u);if(n-last>90){last=n;Snd.coin(u*4)}if(u<1)requestAnimationFrame(f)})(t0)}

/* ---- story cards ---- */
function story(key){const P=(STORY[key]||[]).filter(c=>!c.unless||!Save.s.bought.includes(c.unless));if(!P.length)return Promise.resolve();return new Promise(done=>{let i=0;const draw=()=>{$('storyArt').innerHTML=svg(P[i].a());$('storyText').textContent=P[i].t;$('dots').innerHTML=P.length>1?P.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join(''):'';$('storyNext').textContent=i<P.length-1?'Next':'Continue';$('storySkip').style.visibility=P.length>1&&i<P.length-1?'':'hidden'};
  const close=()=>{off('story');done()};on('storyNext',()=>{Snd.tap();if(++i<P.length)draw();else close()});on('storySkip',()=>{Snd.tap();close()});draw();off('story',false);$('storyNext').focus({preventScroll:true})})}
const once=async(id,key)=>{if(Save.s.seen[id])return;await story(key||id);Save.s.seen[id]=1;Save.write()};

/* ---- screens ---- */
const sheets=()=>document.querySelectorAll('.sheet').forEach(s=>s.classList.add('off'));
async function playRoom(id){if(busy)return;busy=true;sheets();const h=houseOf(id),L=DATA.levels[id],first=!Save.s.seen.intro;
  if(first)await once('intro');if(h.rooms[0]===id&&!Save.done(id))await once('in:'+h.id);
  cur=id;$('curT').textContent=L.title;$('curB').style.width='0';off('curtain',false);await wait(380);off('title');Town.show(false);document.body.dataset.scr='room';FX.clear();
  $('bg').style.backgroundColor=L.page||'#FFF4E0';const pc=L.print||'#F6DDBD';$('bg').style.backgroundImage=`url("${svgURL(paw(48,52,1.15,pc,.6)+G('rotate(18 143 147)',paw(143,147,1.15,pc,.6))+`<circle cx="143" cy="50" r="4" fill="${pc}" opacity=".6"/><circle cx="48" cy="147" r="4" fill="${pc}" opacity=".6"/>`,'0 0 190 190',150,150)}")`;
  const r=Save.room(id);Snd.setMusic(Save.s.set.music&&Save.s.set.sound,L.background.wall.type==='night'?'night':'room');
  try{await Room.open(L,{placed:r.placed,hints:r.hints,misses:r.misses,first,sort:Save.s.sort,onload:p=>$('curB').style.width=p*100+'%'},{
    place(s){if(!r.placed.includes(s))r.placed.push(s);Save.write()},stats(q){r.hints=q.hints;r.misses=q.misses;Save.write()},finish:finished});await wait(120)}
  catch(e){console.error(e);toast('That room would not open. Please try again.');busy=false;off('curtain');return goMap(h.id)}
  off('curtain');busy=false}
function finished(st){const h=houseOf(cur),w=Save.finish(cur,st),i=h.rooms.indexOf(cur),more=i<h.rooms.length-1&&!Save.done(h.rooms[i+1]);
  $('doneT').textContent=w.first?DATA.levels[cur].title+' is warm again':'Just as cosy as before';$('earn').innerHTML=pawI(Save.paws(cur))+w.lines.map(q=>`<span>${q[0]} <b>+${q[1]}</b></span>`).join('')+`<span>${COIN} <b>${Save.s.coins}</b></span>`;
  const n=$('next');n.textContent=more?'Next room':'Back to town';n.onclick=()=>{Snd.tap();if(more)playRoom(h.rooms[i+1]);else goMap(h.id)};setTimeout(()=>Snd.coin(2),1500)}
async function goMap(focus){if(busy)return;busy=true;sheets();off('photo');off('curtain',false);$('curT').textContent="Momo's Town";$('curB').style.width='100%';await wait(380);Room.unload();cur=null;FX.clear();document.body.dataset.scr='map';off('title');Town.show(true);
  coins(shownCoins!==Save.s.coins);giftDot();const f=focus||(Town.next||{def:HOUSES[0]}).def.id;Town.focus(f,0,true);mapMusic();off('curtain');busy=false;await events()}
const mapMusic=()=>Snd.setMusic(Save.s.set.music&&Save.s.set.sound,Save.s.festival?'night':'day');
/* anything the save says has happened but the player hasn't seen yet, in order. Safe to interrupt and reload at any point */
let running=false;
async function events(){if(running)return;running=true;try{
  for(const h of HOUSES)if(!h.soon&&Save.complete(h)&&!Save.s.seen['out:'+h.id]){Town.focus(h.id);await wait(700);Town.celebrate(h.id);Snd.unlock();toast(h.neighborName?h.neighborName+' moved in':h.name+' is complete');await wait(2300);if(cur)return;await once('out:'+h.id);
    const nx=HOUSES.find(q=>q.unlock&&q.unlock.after===h.id&&Save.visible(q)&&!Save.s.bought.includes(q.id));if(nx){Town.sync();Town.focus(nx.id);await wait(900);Town.celebrate(nx.id);Snd.unlock();toast(nx.name+' is open');await wait(1200)}}
  if(Save.allDone()&&!Save.s.festival){Save.s.festival=true;Save.write()}
  if(Save.s.festival&&!Save.s.seen.festival){mapMusic();Town.sync();Town.fire=2.6;Town.plazaView();Snd.done();toast('The Town Festival begins');await wait(calm?2500:6500);if(cur)return;Town.fire=.9;await story('festival');await groupPhoto();await story('credits');Save.s.seen.festival=1;Save.write();Town.focus('clock');await wait(1500);await story('tease');Town.fire=.35;Town.wide()}
  }finally{running=false;Town.fire=Math.min(Town.fire,.35)}}

/* ---- sheets ---- */
function openHouse(h){if(busy||running)return;const open=Save.unlocked(h),u=h.unlock||{},p=Save.progress(h);let b=`<div class="head"><div><h2 id="houseH">${h.name}<span lang="zh-Hant">${h.zh||''}</span></h2><p>${h.about||''}</p></div><button class="round" data-x aria-label="Close">${ICON.x}</button></div>`;
  if(h.soon)b+=`<p>Something is ticking in there. It isn't ready for visitors yet.</p>`;
  else if(!open){const can=Save.canBuy(h);b+=`<p>${h.vip?'A VIP house. ':''}Finish ${Save.house(u.after).name} to open the gate${u.price?', or unlock it early with paw coins':''}.</p>`+(u.price?`<button class="btn main" id="buy" ${can?'':'disabled'}>${COIN} Unlock for ${u.price}</button>${can?'':`<p>You have ${Save.s.coins}. Replays and the daily gift earn more.</p>`}`:'')}
  else b+=`<p>${Math.round(p*100)}% restored</p>`+h.rooms.map((r,i)=>{const L=DATA.levels[r],q=Save.s.rooms[r],o=Save.roomOpen(h,i),dn=Save.done(r),part=q&&q.placed.length;return`<button class="roomrow ${o&&!dn?'next':''}" data-r="${r}" ${o?'':'disabled'}><span class="ic">${icon(L.icon||L.stickers[0].id)}</span><span class="tx">${L.title}<small>${!o?'Finish the room before this one':part?`${part} of ${L.stickers.length} placed`:dn?'Play again':L.stickers.length+' stickers'}</small></span>${dn?pawI(Save.paws(r)):''}</button>`}).join('');
  $('houseC').innerHTML=b;$('houseC').querySelectorAll('[data-r]').forEach(e=>e.onclick=()=>{Snd.init();Snd.tap();playRoom(e.dataset.r)});$('houseC').querySelector('[data-x]').onclick=()=>{Snd.tap();sheets()};
  const buy=$('buy');if(buy)buy.onclick=()=>{if(Save.buy(h)){coins(true);sheets();Town.sync();Town.focus(h.id);Town.celebrate(h.id);Snd.unlock();toast(h.name+' is open')}};off('house',false)}
const giftDot=()=>$('gift').classList.toggle('ready',Save.dailyReady());
function openDaily(){if(running)return;const got=Save.claimDaily();if(got){coins(true);Snd.unlock()}giftDot();const have=new Set(Save.s.daily.got);
  $('dailyC').innerHTML=`<div class="head"><div><h2>${got?'Today’s sticker':'Daily stickers'}</h2><p>${got?`A new one for the book, and ${COIN} ${ECON.daily}.`:'Come back tomorrow for another.'}</p></div><button class="round" data-x aria-label="Close">${ICON.x}</button></div>${got?`<div style="width:150px;height:150px;margin:0 auto">${icon(got)}</div>`:''}<div class="book">${DATA.town.daily.map(d=>`<div>${have.has(d)?icon(d):''}</div>`).join('')}</div>`;$('dailyC').querySelector('[data-x]').onclick=()=>{Snd.tap();sheets()};off('daily',false)}
function openSet(){if(running)return;const s=Save.s.set,row=(k,n)=>`<div class="set"><span>${n}</span><button class="tog" data-t="${k}" aria-label="${n}" aria-pressed="${s[k]}"></button></div>`;
  $('setC').innerHTML=`<div class="head"><h2>Settings</h2><button class="round" data-x aria-label="Close">${ICON.x}</button></div>${row('sound','Sound')}${row('music','Music')}<div class="set"><span>Story so far</span><button class="btn" id="again">Watch</button></div><div class="set"><span>Progress</span><button class="btn" id="wipe">Reset</button></div>${Save.persistent?'':'<p>This browser is blocking storage, so progress will be lost when you close the page.</p>'}`;
  $('setC').querySelector('[data-x]').onclick=()=>{Snd.tap();sheets()};$('setC').querySelectorAll('[data-t]').forEach(e=>e.onclick=()=>{const k=e.dataset.t;s[k]=!s[k];e.setAttribute('aria-pressed',s[k]);Save.write();applySound();Snd.tap()});
  $('again').onclick=async()=>{sheets();running=true;await story('intro');for(const k of['in:bakery','in:villa','out:cottage','out:bakery','out:villa','festival'])if(Save.s.seen[k]&&!k.startsWith('in:'))await story(k);running=false};
  let armed=false;$('wipe').onclick=()=>{if(!armed){armed=true;$('wipe').textContent='Erase everything?';$('wipe').classList.add('main');return}Save.reset();sheets();coins();giftDot();Town.sync();mapMusic();Town.focus(HOUSES[0].id);title()};off('set',false)}
function applySound(){Snd.init();Snd.set(Save.s.set.sound);muteIcon();cur?Snd.setMusic(Save.s.set.music&&Save.s.set.sound):mapMusic()}
const muteIcon=()=>{const v=Save.s.set.sound;$('mute').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="#FBB9C5"/>${v?'<path d="M15.500 9.300a4 4 0 0 1 0 5.400M18.300 6.600a8 8 0 0 1 0 10.800"/>':'<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;$('mute').setAttribute('aria-pressed',v)};

/* ---- photos ---- */
const canShare=()=>{try{return!!(navigator.canShare&&navigator.canShare({files:[new File([shot],shotName,{type:'image/png'})]}))}catch(e){return false}};
let photoDone=null;
async function showPhoto(c,name,alt){Snd.shutter();const f=$('flash');f.style.transition='none';f.style.opacity=.95;shot=await new Promise(r=>c.toBlob(r,'image/png'));shotName=name;const i=$('shot');if(i.src)URL.revokeObjectURL(i.src);i.src=URL.createObjectURL(shot);i.alt=alt;$('share').style.display=canShare()?'':'none';
  requestAnimationFrame(()=>{f.style.transition='';f.style.opacity=0;off('photo',false);if(cur)off('done')})}
async function groupPhoto(){const i=await load(groupScene(),'0 0 600 450',1200,900),c=mk(1080,1350),x=c.getContext('2d');x.fillStyle='#C3B1F0';x.fillRect(0,0,1080,1350);x.fillStyle='#FFFDF7';x.fillRect(16,16,1048,1318);x.save();x.beginPath();x.rect(54,54,972,1088);x.clip();x.drawImage(i,(1080-1451)/2,54,1451,1088);x.restore();
  x.strokeStyle='#EBD3BC';x.lineWidth=3;x.strokeRect(54,54,972,1088);x.fillStyle=INK;x.textAlign='center';x.font=`800 56px ${FONT}`;x.fillText('Town Festival  小鎮嘉年華',540,1232);x.font=`600 30px ${FONT}`;x.fillStyle='#8A6450';x.fillText("Momo, Rabbit and Bear · Momo's Town",540,1288);
  await showPhoto(c,'momos-town-festival.png','Festival photo of Momo, Rabbit and Bear');await new Promise(r=>photoDone=r)}

/* ---- wiring ---- */
on('snap',()=>showPhoto(Room.photo({tint:houseOf(cur).tint}),cur+'.png','Photo of the finished '+DATA.levels[cur].title));
on('back',()=>{off('photo');if(cur)off('done',false);const f=photoDone;photoDone=null;f&&f()});
on('share',()=>navigator.share({files:[new File([shot],shotName,{type:'image/png'})],title:"Momo's Town"}).catch(()=>{}));
on('save',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(shot);a.download=shotName;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('No download? Press and hold the photo to save it.')});
on('home',()=>{Snd.tap();goMap(houseOf(cur).id)});on('hint',()=>Room.hint());on('mute',()=>{Save.s.set.sound=!Save.s.set.sound;Save.write();applySound()});
on('sort',()=>{Save.s.sort=Room.cycleSort();Save.write()});on('gift',()=>{Snd.tap();openDaily()});on('gear',()=>{Snd.tap();openSet()});
document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('pointerdown',e=>{if(e.target===s)sheets()}));
addEventListener('keydown',e=>{if(e.key==='Escape')sheets()});
Town.onTap=h=>{if(!running&&!busy){Snd.init();Snd.tap();Town.focus(h.id);openHouse(h)}};
function title(){const fresh=!Save.s.seen.intro;$('play').textContent=fresh?'Play':'Continue';off('title',false);on('play',()=>{applySound();Snd.tap();if(fresh)playRoom(HOUSES[0].rooms[0]);else{off('title');mapMusic();events()}})}
for(const t of['touchmove','gesturestart','dblclick','contextmenu','dragstart'])document.addEventListener(t,e=>{const c=e.target.closest;if(!c||!(e.target.closest('#shot')||(t==='touchmove'&&e.target.closest('.sheet .card'))))e.preventDefault()},{passive:false});
document.addEventListener('wheel',e=>e.ctrlKey&&e.preventDefault(),{passive:false});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{FX.size();cur?Room.resize():Town.resize()},120)});
addEventListener('pagehide',()=>Save.write());

/* ---- one loop for everything ---- */
let last=0;function loop(now){requestAnimationFrame(loop);const dt=Math.min(.034,(now-last)/1000||.016);last=now;if(cur)Room.frame(now,dt);else Town.frame(now,dt);FX.step(dt)}

(async()=>{Save.load();Snd.set&&(Save.s.set.sound?0:Snd.set(false));muteIcon();$('curP').innerHTML=face(0,0,1,{fur:'#FFC27F',stripes:'#EE9C55',muzzle:'#FFF6E8'});
  $('hand').innerHTML=`<svg viewBox="-30 -30 80 90">${sh('M-14 52C-22 20-20-14 0-18S24 20 18 52Z','#FFC27F',pa('M-26 36H-10M-26 46H-12M28 36H12M28 46H14','none',6,'#EE9C55'),5)}${paw(1,-1,.72,'#F78FA2')}</svg>`;
  $('fill').innerHTML=`<svg viewBox="-66 -72 132 126">${face(0,0,1,{fur:'#FFC27F',stripes:'#EE9C55',muzzle:'#FFF6E8'})}</svg>`;
  $('coins').insertAdjacentHTML('afterbegin',COIN);FX.size();await Town.init(DATA.town);Town.show(true);coins();giftDot();Town.focus((Town.next||{def:HOUSES[0]}).def.id,0,true);title();off('curtain');requestAnimationFrame(loop);
  if('serviceWorker'in navigator&&/^http/.test(location.protocol)&&isSecureContext&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{})})();

// browsers without overflow:clip: undo any scroll at once
addEventListener('scroll',()=>{for(const e of[document.documentElement,document.body])if(e.scrollTop||e.scrollLeft)e.scrollTop=e.scrollLeft=0},true);
