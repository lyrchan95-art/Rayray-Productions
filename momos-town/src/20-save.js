/* SAVE + ECONOMY. Pure state: no DOM. Everything the map and rooms show is derived from here. */
const ECON={base:100,noHint:25,noMiss:25,replay:20,daily:25};
const Save=(()=>{const KEY='momos-town.save',V=2;
  const blank=()=>({v:V,coins:0,rooms:{},bought:[],seen:{},festival:false,daily:{last:'',got:[]},set:{sound:true,music:true},sort:'mix'});
  /* each entry upgrades a save from that version to the next one */
  const MIG={1:s=>({...s,v:2,daily:s.daily||{last:'',got:[]},set:{sound:s.sound!==false,music:true}})};
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},strs=x=>Array.isArray(x)?x.filter(q=>typeof q==='string'):[];
  const clean=raw=>{let s=obj(raw);if(!(s.v>=1))return blank();while(s.v<V&&MIG[s.v])s=MIG[s.v](s);const b=blank(),o={...b,...s,v:Math.max(V,s.v)};
    o.coins=Math.max(0,Math.floor(+o.coins||0));o.bought=strs(o.bought);o.seen=obj(o.seen);o.set={...b.set,...obj(o.set)};const d=obj(o.daily);o.daily={last:typeof d.last==='string'?d.last:'',got:strs(d.got)};o.festival=!!o.festival;
    const rooms={};for(const[k,r]of Object.entries(obj(o.rooms))){const q=obj(r);rooms[k]={done:!!q.done,hint0:!!q.hint0,miss0:!!q.miss0,placed:strs(q.placed),hints:+q.hints||0,misses:+q.misses||0}}o.rooms=rooms;return o};
  let s=blank(),ok=true;
  const api={get s(){return s},get persistent(){return ok},clean,
    load(){try{const t=localStorage.getItem(KEY);s=t?clean(JSON.parse(t)):blank()}catch(e){s=blank();try{localStorage.setItem(KEY+'.probe','1');localStorage.removeItem(KEY+'.probe')}catch(_){ok=false}}return s},
    write(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){ok=false}},
    reset(){const set=s.set;s=blank();s.set=set;api.write()},
    room(id){return s.rooms[id]||(s.rooms[id]={done:false,hint0:false,miss0:false,placed:[],hints:0,misses:0})},
    /* ---- derived ---- */
    done:id=>!!(s.rooms[id]&&s.rooms[id].done),
    paws:id=>{const r=s.rooms[id];return r&&r.done?1+r.hint0+r.miss0:0},
    house:id=>DATA.town.houses.find(h=>h.id===id),
    complete:h=>h.rooms.length>0&&h.rooms.every(api.done),
    progress(h){if(!h.rooms.length)return 0;let p=0;for(const r of h.rooms){const L=DATA.levels[r],q=s.rooms[r];p+=!q?0:q.done?1:L?Math.min(.99,q.placed.length/L.stickers.length):0}return p/h.rooms.length},
    unlocked(h){if(h.soon)return false;const u=h.unlock||{};return!u.after||s.bought.includes(h.id)||api.complete(api.house(u.after))},
    canBuy:h=>!h.soon&&!!(h.unlock&&h.unlock.price)&&!api.unlocked(h)&&s.coins>=h.unlock.price,
    buy(h){if(!api.canBuy(h))return false;s.coins-=h.unlock.price;s.bought.push(h.id);api.write();return true},
    roomOpen(h,i){return api.unlocked(h)&&(i===0||api.done(h.rooms[i-1])||api.done(h.rooms[i]))},
    visible:h=>!h.after||(h.after==='festival'?s.festival:api.complete(api.house(h.after))),
    allDone:()=>DATA.town.houses.filter(h=>!h.soon&&!h.side).every(api.complete),
    /* pays the base once, each bonus once, and a small thank-you for replays */
    finish(id,st){const r=api.room(id),L=[];if(!r.done)L.push(['Room restored',ECON.base]);else L.push(['Replay',ECON.replay]);
      if(!st.hints&&!r.hint0){L.push(['No hints',ECON.noHint]);r.hint0=true}if(!st.misses&&!r.miss0){L.push(['No wrong drops',ECON.noMiss]);r.miss0=true}
      const first=!r.done;r.done=true;r.placed=[];r.hints=r.misses=0;const total=L.reduce((t,q)=>t+q[1],0);s.coins+=total;api.write();return{lines:L,total,first}},
    today(){const d=new Date;return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()},
    dailyReady:()=>s.daily.last!==api.today(),
    claimDaily(){if(!api.dailyReady())return null;const pool=DATA.town.daily,next=pool[s.daily.got.length%pool.length];s.daily.last=api.today();s.daily.got.push(next);s.coins+=ECON.daily;api.write();return next}};
  return api})();
