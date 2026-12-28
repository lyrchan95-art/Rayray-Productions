// The simulation: floor plan, path-finding, guests, staff, the player and the working day.
// No drawing and no page elements in here, so it can also run in Node (see test/play.js).
const HOUR = 17.2;            // real seconds in one game hour at normal speed
const NIGHT_SPEED = 9;        // how much faster the small hours pass once everyone is in bed
const LAST_DAY = 12;          // four acts of three days after the opening
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

class Sim {
  constructor(def, index, saved) {
    this.h = def; this.i = index; this.on = {}; this.log = [];
    this.diff = 1 + index * .09;                       // everything that ramps from hotel to hotel hangs off this
    this.costK = 1 + index * .16;
    this.parsePlan();
    this.agents = []; this.jobs = []; this.fx = []; this.uid = 1;
    const s = this.s = Object.assign({
      cash: Math.round(1500 * this.costK), rep: 3, day: 0, t: 8, open: false, act: 0, plots: {}, items: [], staff: [], guests: [],
      meals: 0, served: 0, asked: 0, right: 0, stars: [], earned: 0, rate: 1, memory: 0, storyStep: 0, storyMood: 0, spec: 50, L: {}, done: false,
      today: { in: 0, out: 0, served: 0, lost: 0 }, pending: [], seenEvents: [], used: {}, played: 0, warned: 0, loans: 0, chat: 0
    }, saved || {});
    if (!saved) { s.cash = Math.round((['kitchen', 'dining', 'bedroom', 'bedroom'].flatMap(k => this.suggest(k)).reduce((n, t) => n + this.price(t), 0) + 430 * this.costK + Object.values(this.plan).map(p => p.price).sort((a, b) => a - b).slice(1, 5).reduce((a, b) => a + b)) / 10) * 10; s.hire = this.makeHires(); this.localInit(); }
    s.guests.forEach(g => { g.act = null; g.path = []; });
    this.p = { kind: 'me', x: this.gate.x, z: this.gate.z - .2, l: 0, a: Math.PI, path: [], queue: [], sp: 3.1, energy: 100, mv: 0 };
    s.staff.forEach(w => { w.act = null; w.path = []; });
    s.guests = s.guests.filter(g => g.st !== 'gone');
    s.items.forEach(i => { i.by = 0; });
    this.liftInit(); this.refresh();
  }
  emit(name, ...a) { (this.on[name] || (() => {}))(...a); }
  say(text, tone) { this.emit('toast', text, tone); }

  // ---------- floor plan
  parsePlan() {
    const h = this.h; this.W = 0; this.D = 0;
    h.levels.forEach(l => { this.W = Math.max(this.W, l.m[0].length); this.D = Math.max(this.D, l.m.length); });
    this.N = this.W * this.D; this.map = []; this.plan = {}; this.links = {}; this.herit = [];
    h.levels.forEach((l, li) => {
      const row = Array(this.N).fill(' ');
      l.m.forEach((r, z) => [...r].forEach((c, x) => {
        row[z * this.W + x] = c;
        if (/[A-Z]/.test(c)) (this.plan[c] = this.plan[c] || { k: c, l: li, t: [] }).t.push([x, z]);
        if (/\d/.test(c)) (this.links[c] = this.links[c] || []).push({ l: li, x, z });
        if (c === '$') this.desk = { l: li, x, z };
        if (c === '@') this.gate = { l: li, x, z };
        if (c === '%') this.pier = { l: li, x, z };
        if (c === '&') this.herit.push({ l: li, x, z });
      }));
      this.map.push(row);
    });
    for (const p of Object.values(this.plan)) {
      const xs = p.t.map(t => t[0]), zs = p.t.map(t => t[1]);
      p.cx = xs.reduce((a, b) => a + b) / xs.length; p.cz = zs.reduce((a, b) => a + b) / zs.length;
      let best = 1e9; // one door, onto a hall if possible, nearest the middle of a side
      for (const [x, z] of p.t) for (const [dx, dz] of DIRS) {
        const c = this.at(p.l, x + dx, z + dz); if (!/[.,bs]/.test(c) || !c.trim()) continue;
        const d = Math.hypot(x - p.cx, z - p.cz) + (c === '.' ? 0 : 3) - (dz === 1 ? .2 : 0);
        if (d < best) { best = d; p.door = { x, z, dx, dz }; }
      }
      p.price = Math.round((70 + p.t.length * 9) * this.costK / 10) * 10;
    }
  }
  at(l, x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.D || !this.map[l] ? ' ' : this.map[l][z * this.W + x]; }
  id(l, x, z) { return l * this.N + Math.round(z) * this.W + Math.round(x); }
  un(n) { const l = n / this.N | 0, r = n % this.N; return { l, x: r % this.W, z: r / this.W | 0 }; }
  zOff(l) { return this.h.levels[l].z || 0; }
  world(l, x, z) { return [x, this.h.levels[l].y, z + this.zOff(l)]; }
  // rebuild what can be walked on, after any building work
  refresh() {
    const s = this.s, T = this.h.levels.length * this.N; this.walk = new Uint8Array(T);
    for (let l = 0; l < this.h.levels.length; l++) for (let i = 0; i < this.N; i++) {
      const c = this.map[l][i];
      this.walk[l * this.N + i] = /[.,bs@%\dg]/.test(c) || (/[A-Z]/.test(c) && s.plots[c]) ? 1 : 0;
    }
    this.solid = {};
    for (const it of s.items) if (!ITEMS[it.t].rug && !(ITEMS[it.t].hall && !it.p)) for (const [x, z] of this.cells(it)) { this.walk[this.id(it.l, x, z)] = 0; this.solid[this.id(it.l, x, z)] = it; }
    this.linkAt = {};
    for (const k in this.links) for (const a of this.links[k]) this.linkAt[this.id(a.l, a.x, a.z)] = this.links[k].filter(b => b !== a && (this.h.lift || Math.abs(b.l - a.l) === 1)).map(b => this.id(b.l, b.x, b.z));
    this.rooms = Object.keys(s.plots).map(k => this.roomInfo(k));
    this.byPlot = Object.fromEntries(this.rooms.map(r => [r.k, r]));
    this.emit('rebuilt');
  }
  open(l, x, z, dx, dz) { // can someone step from this tile to its neighbour?
    const a = this.at(l, x, z), b = this.at(l, x + dx, z + dz), A = /[A-Z]/.test(a), B = /[A-Z]/.test(b);
    if (!this.walk[this.id(l, x + dx, z + dz)] || x + dx < 0 || x + dx >= this.W || z + dz < 0 || z + dz >= this.D) return false;
    if (a === b || (!A && !B)) return true;
    const is = (k, px, pz, qx, qz) => { const d = this.plan[k].door; return d && d.x === px && d.z === pz && d.x + d.dx === qx && d.z + d.dz === qz; };
    if (A && is(a, x, z, x + dx, z + dz)) return true;
    return B && is(b, x + dx, z + dz, x, z);
  }
  path(from, goals) { // breadth-first; stairs and lifts cost a few steps more
    const T = this.walk.length, prev = this._prev && this._prev.length === T ? this._prev.fill(-1) : (this._prev = new Int32Array(T).fill(-1));
    const goal = new Set(goals); if (goal.has(from)) return [];
    let q = [from], late = []; prev[from] = from;
    while (q.length || late.length) {
      const nq = [];
      for (const n of q) {
        const { l, x, z } = this.un(n);
        const end = () => { const p = []; let c = n; while (c !== from) { p.push(c); c = prev[c]; } return p.reverse(); };
        if (goal.has(n) && n !== from) return end();
        for (const [dx, dz] of DIRS) if (this.open(l, x, z, dx, dz)) { const m = this.id(l, x + dx, z + dz); if (prev[m] < 0) { prev[m] = n; nq.push(m); } }
        if (this.linkAt[n]) for (const m of this.linkAt[n]) if (prev[m] < 0) { late.push([4, m, n]); }
      }
      late = late.filter(e => { if (--e[0] <= 0 || !nq.length) { if (prev[e[1]] < 0) { prev[e[1]] = e[2]; nq.push(e[1]); } return false; } return true; });
      q = nq;
    }
    return null;
  }
  // ---------- rooms and furniture
  dims(it) { const d = ITEMS[it.t]; return it.r % 2 ? [d.d, d.w] : [d.w, d.d]; }
  cells(it) { const [w, d] = this.dims(it), c = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) c.push([it.x + i, it.z + j]); return c; }
  beside(it) { // tiles someone can stand on to use it
    const out = [];
    for (const [x, z] of this.cells(it)) for (const [dx, dz] of DIRS) { const n = this.id(it.l, x + dx, z + dz); if (this.at(it.l, x + dx, z + dz) !== ' ' && this.walk[n] && (!it.p || this.at(it.l, x + dx, z + dz) === it.p)) out.push(n); }
    if (!out.length || ITEMS[it.t].rug) for (const [x, z] of this.cells(it)) if (this.walk[this.id(it.l, x, z)]) out.push(this.id(it.l, x, z));
    return out;
  }
  fits(it, ignore) {
    const s = this.s, d = ITEMS[it.t]; let plot;
    for (const [x, z] of this.cells(it)) {
      const c = this.at(it.l, x, z);
      if (/[A-Z]/.test(c)) { if (!s.plots[c]) return 'Buy this room first'; } else if (!d.hall) return 'This belongs inside a room'; else if (!/[.,gs]/.test(c)) return 'Nothing can stand there';
      const pk = /[A-Z]/.test(c) ? c : ''; if (plot === undefined) plot = pk; else if (plot !== pk) return 'It has to sit in one room';
      for (const o of s.items) if (o !== ignore && o.l === it.l && !!ITEMS[o.t].rug === !!d.rug && this.cells(o).some(e => e[0] === x && e[1] === z)) return 'Something is already there';
      if (!d.rug && plot) { const dr = this.plan[plot].door; if (dr.x === x && dr.z === z) return 'That would block the door'; }
      if (this.desk.l === it.l && !plot && this.desk.x === x && Math.abs(this.desk.z - z) <= 1) return 'Keep the front desk clear';
    }
    it.p = plot || '';
    if (it.p && !d.rug) { // every piece in the room must still be reachable from the door
      const dr = this.plan[it.p].door, set = new Set(this.plan[it.p].t.map(t => t[0] + ',' + t[1])), all = s.items.filter(o => o !== ignore && o.p === it.p && !ITEMS[o.t].rug).concat(it);
      all.forEach(o => this.cells(o).forEach(c => set.delete(c + '')));
      const seen = new Set([dr.x + ',' + dr.z]), st = [[dr.x, dr.z]];
      while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of DIRS) { const k = (x + dx) + ',' + (z + dz); if (set.has(k) && !seen.has(k)) { seen.add(k); st.push([x + dx, z + dz]); } } }
      for (const o of all) if (!this.cells(o).some(([x, z]) => DIRS.some(([dx, dz]) => seen.has((x + dx) + ',' + (z + dz))))) return 'Leave a way through to everything';
    }
    return '';
  }
  price(t) { return Math.round(ITEMS[t].p * this.costK / 5) * 5; }
  place(t, l, x, z, r, moving) {
    const it = moving || { id: this.uid++ + Math.random(), t, dirty: 0, broken: 0, fuel: 0, by: 0 }, old = { ...it };
    if (!moving && this.s.cash < this.price(t)) return 'Not enough money';
    Object.assign(it, { l, x, z, r }); const no = this.fits(it, moving);
    if (no) { Object.assign(it, old); return no; }
    if (!moving) { this.pay(this.price(t)); this.s.items.push(it); if (ITEMS[t].fuel) it.fuel = 4; }
    this.refresh(); return '';
  }
  sell(it) { this.s.items.splice(this.s.items.indexOf(it), 1); this.s.cash += Math.round(this.price(it.t) * (this.s.open ? .6 : 1)); for (const g of this.s.guests) if (g.bed === it.id) { g.bed = null; g.st = 'room'; } this.dropJobs(j => j.it === it); this.refresh(); }
  buyPlot(k, kind) {
    const s = this.s, p = this.plan[k];
    if (!s.plots[k]) { if (s.cash < p.price) return 'Not enough money'; if (this.hidden(k)) return 'Explore this part of the house first'; this.pay(p.price); }
    s.plots[k] = { kind, dirty: 0 }; this.refresh(); return '';
  }
  sellPlot(k) { // only an empty, unoccupied room; full refund until the doors open
    const s = this.s; if (s.items.some(i => i.p === k)) return 'Clear the furniture first';
    for (const a of [this.p, ...s.staff, ...s.guests]) if (a.l === this.plan[k].l && this.at(a.l, Math.round(a.x), Math.round(a.z)) === k) { const d = this.plan[k].door; a.x = d.x + d.dx; a.z = d.z + d.dz; a.path = []; }
    delete s.plots[k]; s.cash += Math.round(this.plan[k].price * (s.open ? .6 : 1)); this.refresh(); return '';
  }
  suggest(kind) {
    const L = this.h.items, sp = this.h.special.needs, has = t => L.includes(t);
    const base = { bedroom: ['bed', 'lamp', 'rug', 'plant', 'chair'], dining: ['table', 'table', 'table', 'table', 'plant', 'lamp'], kitchen: ['stove', 'stove', 'plant'], lounge: ['sofa', 'books', 'rug', 'chair', 'lamp'], staffroom: ['bunk', 'bunk', 'plant'], special: [sp, sp, 'lamp', 'chair', 'rug'] }[kind].slice();
    if (has('hearth') && kind !== 'staffroom' && kind !== 'kitchen') base.splice(1, 0, 'hearth');
    return base;
  }
  furnish(k, list) { // “Furnish for me”: sensible starter set, big pieces to the walls
    const p = this.plan[k], kind = this.s.plots[k].kind; let n = 0;
    for (const t of list || this.suggest(kind)) {
      if (this.s.cash < this.price(t)) break;
      let best = null, bs = -1e9;
      for (const [x, z] of p.t) for (let r = 0; r < 4; r++) {
        const it = { t, l: p.l, x, z, r, id: -1 }; if (this.fits(it)) continue;
        const [w, d] = this.dims(it), mx = x + (w - 1) / 2, mz = z + (d - 1) / 2;
        let wall = 0; for (const [cx, cz] of this.cells(it)) for (const [dx, dz] of DIRS) if (this.at(p.l, cx + dx, cz + dz) !== k) wall++;
        const faces = [[0, 1], [1, 0], [0, -1], [-1, 0]][r], back = this.at(p.l, Math.round(mx - faces[0] * (r % 2 ? w / 2 + .5 : 1) - 0), Math.round(mz - faces[1] * (r % 2 ? 1 : d / 2 + .5))) !== k;
        const sc = (ITEMS[t].rug || t === 'table' ? -Math.hypot(mx - p.cx, mz - p.cz) : wall * 1.2 + (back ? 2 : 0) + Math.hypot(x - p.door.x, z - p.door.z) * .3) + rnd(.1);
        if (sc > bs) { bs = sc; best = it; }
      }
      if (best && !this.place(t, best.l, best.x, best.z, best.r)) n++;
    }
    return n;
  }
  roomInfo(k) {
    const pl = this.s.plots[k], p = this.plan[k], its = this.s.items.filter(i => i.p === k), A = p.t.length;
    let b = 0, c = 0; const kinds = new Set();
    for (const i of its) { const d = ITEMS[i.t], f = i.broken ? 0 : kinds.has(i.t) ? .45 : 1; b += d.b * f; c += d.c * f; kinds.add(i.t); }
    const beds = its.filter(i => ITEMS[i.t].use === 'sleep'), need = pl.kind === 'special' ? this.h.special.needs : KINDS[pl.kind].needs;
    const ok = need === 'fun' ? its.some(i => ITEMS[i.t].use === 'fun') : its.some(i => i.t === need || (need === 'bed' && ITEMS[i.t].use === 'sleep'));
    const q = clamp(1 + (b + c) / (6.4 + A * .12) - Math.max(0, beds.length - 1) * .4, 1, 5);
    return { k, kind: pl.kind, l: p.l, q, beds, ok, its, name: pl.kind === 'special' ? this.h.special.kind : KINDS[pl.kind].n };
  }
  pay(n) { this.s.cash -= n; this.emit('cash', -n); }
  gain(n, at) { n = Math.round(n); this.s.cash += n; this.s.earned += n; this.emit('cash', n); if (at) this.fx.push({ ...at, s: '+' + n, life: 1.6 }); }

  // ---------- people
  makeHires() {
    const roles = ['bellhop', 'housekeeper', 'cook', 'host', 'local'], h = this.h, names = NAMES[h.id].split(',');
    return roles.map(role => { const tr = h.staff[Math.random() * 3 | 0]; return { id: this.uid++ + Math.random(), kind: 'staff', role, name: pick(names), tr: h.staff.indexOf(tr), wage: Math.round((22 + rnd(10)) * this.costK * (tr[4] > 1.04 ? 1.15 : 1)), skill: +rnd(.8, 1.15).toFixed(2), look: Math.random() }; });
  }
  hire(i) {
    const s = this.s, w = s.hire[i]; if (!w) return 'Gone'; if (s.cash < w.wage) return 'Not enough money';
    this.pay(w.wage); s.hire.splice(i, 1);
    Object.assign(w, { x: this.gate.x + rnd(-1, 1), z: this.gate.z, l: 0, a: 0, path: [], energy: 100, mood: 75, act: null, mv: 0, xp: 0, boost: 0 }); w.x = this.gate.x; s.staff.push(w); this.emit('people'); return '';
  }
  fire(w) { this.freeJob(w); this.s.staff.splice(this.s.staff.indexOf(w), 1); this.emit('people'); }
  roleName(r) { return { bellhop: 'Bellhop', housekeeper: 'Housekeeper', cook: 'Cook', host: 'Receptionist', local: this.h.role.n }[r]; }
  freeBeds() { const s = this.s, used = new Set(s.guests.map(g => g.bed)); return this.rooms.filter(r => r.kind === 'bedroom' && r.ok).flatMap(r => r.beds.filter(b => !b.dirty && !b.broken && !used.has(b.id)).map(b => ({ b, r }))); }
  bedCount() { return this.rooms.filter(r => r.kind === 'bedroom').reduce((n, r) => n + r.beds.length, 0); }
  spawn(type, extra = {}) {
    const T = this.h.guests[type], s = this.s;
    const g = Object.assign({ id: this.uid++ + Math.random(), kind: 'guest', type, name: pick(NAMES[this.h.id].split(',')), x: this.gate.x, z: this.gate.z, l: this.gate.l, a: Math.PI, path: [], mv: 0, act: null, st: 'arrive', look: Math.random(),
      n: T[4] > 1 && T[4] < 3 ? 2 : T[4], sleep: rnd(70, 95), food: rnd(45, 75), fun: rnd(50, 80), loc: rnd(50, 75), mood: 68, bonus: 0, bags: 1, bed: null, nights: Math.random() < .45 ? 2 : 1, pay: 0, wait: 0, clue: 0, bond: 0, ask: null, askT: rnd(1, 5), lost: 0 }, extra);
    s.guests.push(g); this.emit('people'); return g;
  }
  T(g) { return this.h.guests[g.type]; }
  tileOf(a) { return this.id(a.l, a.x, a.z); }
  go(a, goals) { const from = this.tileOf(a); let start = from; if (!this.walk[from]) { const near = this.nearWalk(a); if (near < 0) return false; start = near; } const p = this.path(start, goals); if (!p) return false; a.path = start === from ? p : [start, ...p]; return true; }
  nearWalk(a) { let b = -1, bd = 1e9; const l = a.l; for (let i = 0; i < this.N; i++) if (this.walk[l * this.N + i]) { const x = i % this.W, z = i / this.W | 0, d = Math.hypot(x - a.x, z - a.z); if (d < bd) { bd = d; b = l * this.N + i; } } return b; }
  roam(a, r = 7) { for (let k = 0; k < 12; k++) { const x = Math.round(a.x + rnd(-r, r)), z = Math.round(a.z + rnd(-r, r)), c = this.at(a.l, x, z); if (/[.,gsb]/.test(c) && c !== ' ' && this.go(a, [this.id(a.l, x, z)])) return true; } return false; }

  move(a, dt, sp) { // follow the path; returns true when it is finished
    a.mv = 0; if (a.ride) return false;
    if (!a.path.length) return true;
    const to = this.un(a.path[0]);
    if (to.l !== a.l) {
      if (this.lift) { this.liftCall(a, to); return false; }
      a.climb = (a.climb || 0) + dt * .55; a.mv = .6;
      if (a.climb >= 1) { a.climb = 0; a.l = to.l; a.x = to.x; a.z = to.z; a.path.shift(); }
      return false;
    }
    if (!this.walk[a.path[0]]) { a.path = []; return true; }
    const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), st = sp * dt * this.pace(a);
    if (d > .001) { const w = Math.atan2(dx, dz); let e = (w - a.a) % 6.2832; if (e > Math.PI) e -= 6.2832; if (e < -Math.PI) e += 6.2832; a.a += e * Math.min(1, dt * 11); }
    a.mv = 1;
    if (st >= d) { a.x = to.x; a.z = to.z; a.path.shift(); this.stepped(a); if (!a.path.length) return true; } else { a.x += dx / d * st; a.z += dz / d * st; }
    return false;
  }
  // ---------- lift or funicular
  liftInit() { const L = this.h.lift; if (!L) return; const c = this.links[1]; this.lift = { cars: [this.newCar(0)], wait: [], stops: c, mode: 0, boost: 0, down: 0 }; if (this.s.L.car2) this.lift.cars.push(this.newCar(c.length - 1)); }
  newCar(at) { return { pos: at, dir: 1, riders: [], hold: 0 }; }
  liftCall(a, to) { const L = this.lift; if (!L.wait.some(w => w.a === a)) L.wait.push({ a, from: a.l, to: to.l, t: 0 }); }
  liftTick(dt) {
    const L = this.lift; if (!L) return; const top = L.stops.length - 1, sp = this.h.lift.speed * (L.down ? .5 : 1) * (1 + Math.min(.6, L.boost)); L.boost = Math.max(0, L.boost - dt * .004);
    L.wait = L.wait.filter(w => this.alive(w.a) && !w.a.ride && w.a.path.length && w.a.l === w.from);
    for (const w of L.wait) { w.t += dt; if (w.a.kind === 'guest') { w.a.wait += dt; if (w.t > 8) this.queuePain(w.a, dt); } }
    for (const c of L.cars) {
      if (c.hold > 0) { c.hold -= dt; continue; }
      const here = Math.round(c.pos);
      if (Math.abs(c.pos - here) < .02) {
        c.pos = here; let moved = 0;
        c.riders = c.riders.filter(r => { if (r.to !== here) return true; const st = L.stops[here]; Object.assign(r.a, { ride: null, l: here, x: st.x, z: st.z }); if (r.a.path.length && this.un(r.a.path[0]).l === here) r.a.path.shift(); moved = 1; return false; });
        const ord = L.wait.filter(w => w.from === here).sort((p, q) => (L.mode === 1 ? (q.a.kind === 'guest') - (p.a.kind === 'guest') : 0) || q.t - p.t);
        for (const w of ord) if (c.riders.length < this.h.lift.cap) { c.riders.push({ a: w.a, to: w.to }); w.a.ride = c; L.wait.splice(L.wait.indexOf(w), 1); moved = 1; }
        if (moved) { c.hold = .9; continue; }
        const others = L.cars.filter(o => o !== c).map(o => Math.round(o.goal ?? o.pos));
        const calls = [...c.riders.map(r => r.to), ...(c.riders.length < this.h.lift.cap ? L.wait.map(w => w.from).filter(f => !others.includes(f) || L.cars.length === 1) : [])];
        if (c.sent !== undefined) { if (c.sent === here) c.sent = undefined; else calls.push(c.sent); }
        if (!calls.length) { const rest = L.mode === 2 ? 0 : here; if (rest !== here) c.goal = rest; else { c.goal = here; continue; } } else {
          if (L.mode === 2 && !c.riders.length && calls.includes(0)) c.goal = 0;
          else { let fwd = calls.filter(f => (f - here) * c.dir > 0); if (!fwd.length) { c.dir *= -1; fwd = calls.filter(f => (f - here) * c.dir > 0); } c.goal = fwd.length ? fwd.reduce((m, f) => Math.abs(f - here) < Math.abs(m - here) ? f : m) : here; }
        }
        if (c.goal === here) continue;
      }
      const d = c.goal - c.pos; c.pos += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
      for (const r of c.riders) r.a.lp = c.pos;
    }
    for (const c of L.cars) c.pos = clamp(c.pos, 0, top);
  }
  alive(a) { return a === this.p || this.s.guests.includes(a) || this.s.staff.includes(a); }

  // ---------- jobs: anything staff or the player can do
  job(type, d) { const key = type + (d.it ? d.it.id : d.g ? d.g.id : d.key || ''); if (this.jobs.some(j => j.key === key)) return; this.jobs.push({ ...d, type, key, t: 0, by: null }); }
  dropJobs(f) { for (const j of this.jobs.filter(f)) { if (j.by) { j.by.act = null; j.by.path = []; } } this.jobs = this.jobs.filter(j => !f(j)); }
  static ROLE = { desk: ['host'], bags: ['bellhop'], clean: ['housekeeper'], clear: ['housekeeper', 'bellhop'], cook: ['cook'], fix: ['local', 'bellhop'], stoke: ['local', 'bellhop'], sweep: ['local', 'housekeeper'], find: ['local', 'bellhop'], restore: ['local'], trim: ['local'], mind: ['local', 'host'] };
  static TIME = { desk: 3.2, bags: 1, clean: 8, clear: 3, cook: 7, fix: 8, stoke: 3, sweep: 6, find: 2, restore: 12, trim: 7, mind: 5 };
  static LABEL = { desk: 'Check in', bags: 'Carry bags', clean: 'Clean the bed', clear: 'Clear the table', cook: 'Cook', fix: 'Mend', stoke: 'Stoke the fire', sweep: 'Sweep the panels', find: 'Show the way', restore: 'Restore', trim: 'Trim the ballast', mind: 'Look after' };
  spots(j) {
    if (j.type === 'desk') return [this.id(this.desk.l, this.desk.x, this.desk.z - 1)];
    if (j.it) return this.beside(j.it);
    if (j.g) return [this.walk[this.tileOf(j.g)] ? this.tileOf(j.g) : this.nearWalk(j.g)];
    if (j.pos) { const o = []; for (const [dx, dz] of DIRS) { const n = this.id(j.pos.l, j.pos.x + dx, j.pos.z + dz); if (this.walk[n]) o.push(n); } return o; }
    return [];
  }
  take(a, j) { const s = this.spots(j); if (!s.length || !this.go(a, s)) return false; if (j.by && j.by !== a) { j.by.act = null; j.by.path = []; } j.by = a; a.act = { job: j, p: 0, phase: 0 }; return true; }
  freeJob(a) { if (a.act && a.act.job) { a.act.job.by = null; a.act.job.phase2 = 0; } a.act = null; a.path = []; a.carry = 0; }
  runJob(a, dt, speed) { // returns true once finished
    const j = a.act.job; if (!this.jobs.includes(j)) { a.act = null; a.carry = 0; return true; }
    if (a.path.length || a.ride) { this.move(a, dt, a.sp || 2.5); return false; }
    if (j.g && !a.act.phase && Math.hypot(j.g.x - a.x, j.g.z - a.z) > 1.8 && j.type !== 'desk') { if (!this.go(a, this.spots(j)) || !a.path.length) { this.freeJob(a); return true; } return false; }
    a.mv = 0; a.busy = 1; const target = j.it || j.g || j.pos; if (target) a.a = Math.atan2(target.x - a.x + .01, target.z - a.z);
    a.act.p += dt * speed; a.act.need = Sim.TIME[j.type] * (j.type === 'restore' || j.type === 'fix' ? 1 + (this.diff - 1) * .5 : 1);
    if (a.act.p < a.act.need) return false;
    if (j.type === 'bags' && !a.act.phase) { // second leg: take them up to the room
      const bed = this.s.items.find(i => i.id === j.g.bed); if (!bed) { this.jobs.splice(this.jobs.indexOf(j), 1); a.act = null; return true; }
      a.act.phase = 1; a.act.p = 0; a.carry = 1; j.g.bags = 2; if (this.go(a, this.beside(bed))) return false;
    }
    this.jobs.splice(this.jobs.indexOf(j), 1); a.act = null; a.carry = 0; a.busy = 0; this.finish(j, a); return true;
  }
  finish(j, a) {
    const s = this.s, me = a === this.p, g = j.g; if (a.xp !== undefined) a.xp++;
    switch (j.type) {
      case 'desk': this.checkIn(g, a); break;
      case 'bags': g.bags = 0; this.cheer(g, me ? 6 : 4); if (me) this.gain(4 * this.costK, a); break;
      case 'clean': j.it.dirty = 0; break;
      case 'clear': j.it.dirty = 0; break;
      case 'cook': s.meals += 3 + (a.skill > 1 ? 1 : 0); this.pay(Math.round(5 * this.costK)); if (s.L.food !== undefined) s.L.food = Math.max(0, s.L.food - 2); break;
      case 'fix': j.it.broken = 0; break;
      default: this.localJob(j, a);
    }
    this.emit('did', j, a);
  }
  cheer(g, n) { g.bonus = clamp(g.bonus + n, -45, 40); this.fx.push({ x: g.x, z: g.z, l: g.l, s: n > 0 ? '♥' : '✕', bad: n < 0, life: 1.3 }); }
  checkIn(g, a) {
    const free = this.freeBeds(); if (!free.length || g.st !== 'desk') { return; }
    const best = free.sort((p, q) => q.r.q - p.r.q)[g.type % 2 && free.length > 1 && !g.story ? free.length >> 1 : 0]; g.bed = best.b.id; g.st = 'in'; g.act = null;
    const wait = g.wait; if (wait > 25 / this.diff) this.cheer(g, -Math.min(14, (wait - 20) * .25)); else this.cheer(g, 4); g.wait = 0;
    g.rate = this.rateFor(best.r, g); g.leave = this.s.day + g.nights; this.s.today.in++; this.job('bags', { g });
    if (this.h.id === 'newyork') g.loc = clamp(g.loc + (wait < 12 ? 20 : -10), 0, 100);
  }
  rateFor(r, g) { return Math.round((42 + r.q * 21) * this.costK * this.T(g)[5] * this.s.rate * (.75 + this.s.rep * .09)); }

  // ---------- the clock
  tick(dt) {
    const s = this.s; if (!s.open) { this.people(dt); this.liftTick(dt); this.fxTick(dt); return; }
    s.played += dt; const night = s.t >= 23.6 || s.t < 7, sp = night ? NIGHT_SPEED : 1, t0 = s.t; s.t += dt * sp / HOUR; const hr = dt * sp / HOUR;
    if (t0 < 24 && s.t >= 24) { s.t -= 24; }
    if (t0 < 7 && s.t >= 7) this.morning();
    this.schedule(hr, night);
    if (night) for (const g of s.guests) { g.nightGo = 1; }
    this.localTick(dt, hr, night); this.people(dt * (night ? 2 : 1), hr, night); this.liftTick(dt); this.fxTick(dt); this.makeJobs(hr);
  }
  fxTick(dt) { for (const f of this.fx) f.life -= dt; this.fx = this.fx.filter(f => f.life > 0); }
  schedule(hr, night) {
    const s = this.s; if (night) return;
    if (s.pending.length && s.t >= s.pending[0].t) { const p = s.pending.shift(); if (s.guests.length < this.bedCount() + 3) this.spawn(p.type, p.extra); }
    if (s.t > 12.5 && s.eventDay !== s.day && s.day > 0) { s.eventDay = s.day; this.event(); }
    if (s.day >= 10 && s.t > 9.5 && s.t < 16 && !s.storyIn) { s.storyIn = 1; this.spawn(0, { story: 1, name: this.h.story.who, nights: 2, wait: 0, n: 1, clue: 1 }); this.emit('story', this.h.story.look); }
    if (s.storyIn && s.storyStep >= 3 && !s.memory && !s.memFail) { s.memFail = 1; if (s.storyMood >= 2) { s.memory = 1; this.emit('memory'); } else { this.say('That wasn’t what they came to hear. They’ll give you one more chance tomorrow.', 'bad'); s.storyRetry = s.day + 1; } }
    if (s.storyRetry && s.day >= s.storyRetry && s.t > 10) { s.storyRetry = 0; s.memFail = 0; s.storyStep = 0; s.storyMood = 0; const g = s.guests.find(q => q.story); if (g) g.leave = s.day + 2; else this.spawn(0, { story: 1, name: this.h.story.who, nights: 2, n: 1, clue: 1 }); }
  }
  demand() { const s = this.s, beds = this.bedCount(); const free = beds - s.guests.filter(g => g.leave > s.day).length; return clamp(Math.round(beds * clamp(.35 + s.rep * .14 - (s.rate - 1) * .7, .3, 1.15)), Math.min(1, free), Math.max(0, free)); }
  planArrivals(n) { const s = this.s; s.pending = Array.from({ length: n }, () => ({ t: rnd(9, 9 + 6.5), type: Math.random() * 4 | 0 })).sort((a, b) => a.t - b.t); }
  morning() {
    const s = this.s; s.day++; s.L.panelDone = 0;
    let wages = 0; for (const w of s.staff) { wages += w.wage; w.energy = Math.min(100, w.energy + 35); w.mood = clamp(w.mood - 3 * this.diff + (w.energy > 70 ? 2 : 0), 0, 100); }
    const upkeep = Math.round(Object.keys(s.plots).length * 5 * this.costK); if (this.h.coin !== '✦' || true) this.pay(wages + upkeep);
    const quit = s.staff.filter(w => w.mood < 12); for (const w of quit) { this.fire(w); this.say(w.name + ' has quit. They were worn out.', 'bad'); }
    for (const i of s.items) if (ITEMS[i.t].use === 'sleep' && s.guests.some(g => g.bed === i.id)) i.dirty = 1;
    s.report = { day: s.day, wages, upkeep, ...s.today, rep: s.rep }; s.today = { in: 0, out: 0, served: 0, lost: 0 };
    s.hire = this.makeHires(); if (s.cash < 0) { s.loans++; s.cash += Math.round(500 * this.costK); s.rep = clamp(s.rep - .2, 1, 5); this.say('The bank covered you with a loan. Your reputation took a knock.', 'bad'); }
    this.planArrivals(this.demand()); this.localMorning(); this.checkAct();
    this.emit('morning', s.report);
  }
  startOpening() { const s = this.s; if (!this.goals().every(g => g.ok)) return false; s.open = true; s.act = 1; s.t = 8.9; s.day = 1; s.today = { in: 0, out: 0, served: 0, lost: 0 }; this.planArrivals(Math.min(this.bedCount(), this.demand())); s.pending.forEach((p, i) => p.t = 9 + i * .55); this.localMorning(); this.emit('opening'); this.emit('act', 1); return true; }

  // ---------- goals: five acts, tougher in each new hotel
  goals() {
    const s = this.s, D = this.diff, H = this.h, R = k => this.rooms.filter(r => r.kind === k && r.ok).length, q = this.rooms.filter(r => r.kind === 'bedroom' && r.ok), avg = q.length ? q.reduce((a, r) => a + r.q, 0) / q.length : 0;
    const max = Object.keys(this.plan).length, G = (t, now, goal, dec = 0) => ({ t, now: Math.min(now, 1e6), goal, ok: now >= goal - 1e-6, dec }), m = n => Math.round(n * this.costK / 10) * 10;
    const beds = this.bedCount();
    return [
      [G('Furnish guest rooms', R('bedroom'), 2), G('Set up a kitchen', R('kitchen'), 1), G('Set up a dining room', R('dining'), 1), G('Hire staff', s.staff.length, 2)],
      [G('Say goodbye to happy guests', s.served, 3), G('Guest beds', beds, max < 9 ? 3 : 4), G('Open a lounge', R('lounge'), 1), G('Answer requests well', s.right, 3)],
      [G('Open the ' + H.special.kind.toLowerCase(), R('special'), 1), G('Reputation', s.rep, 3.2 + this.i * .03, 1), G(H.need + ' in the house', s.spec, Math.round(48 + this.i * .8)), G('Happy guests in total', s.served, Math.round(9 + this.i * .3))],
      [G('Average room quality', avg, 2.9 + this.i * .01, 1), G('Guest beds', beds, max < 9 ? 4 : max < 11 ? 5 : 6), G('Money earned in total', s.earned, m(2600 + this.i * 40)), G('Reputation', s.rep, 3.4 + this.i * .04, 1)],
      [G('Money in hand', s.cash, H.coin ? 0 : m(1100 + this.i * 30)), G('Reputation', s.rep, 3.6 + this.i * .05, 1), G('A memory completed', s.memory, 1), G('Happy guests in total', s.served, Math.round(20 + this.i * .4))]
    ][s.act] || [];
  }
  checkAct() {
    const s = this.s; if (!s.act || s.done) return; const due = [0, 4, 7, 10, LAST_DAY + 1][s.act]; if (s.day < due) return;
    if (this.goals().every(g => g.ok)) { if (s.act === 4) { s.done = true; this.emit('win'); } else { s.act++; this.gain(180 * this.costK * s.act); this.emit('act', s.act); } }
    else this.emit('overtime');
  }
  event() {
    const s = this.s, H = this.h; if (s.day === H.crisis.day) return;
    let left = H.events.map((_, i) => i).filter(i => !s.seenEvents.includes(i)); if (!left.length) { s.seenEvents = []; left = H.events.map((_, i) => i); } const i = pick(left); s.seenEvents.push(i); this.emit('event', H.events[i]);
  }
  effect(e) {
    const s = this.s, k = this.costK; if (e.c) { if (e.c > 0) this.gain(e.c * k); else this.pay(Math.round(-e.c * k)); } if (e.m) for (const g of s.guests) this.cheer(g, e.m); if (e.r) s.rep = clamp(s.rep + e.r, 1, 5);
    for (const w of s.staff) { if (e.s) w.mood = clamp(w.mood + e.s, 0, 100); if (e.e) w.energy = clamp(w.energy + e.e, 0, 100); } if (e.L) { s.spec = clamp(s.spec + e.L, 0, 100); this.localEffect(e.L); }
  }

  // ---------- jobs that appear by themselves
  makeJobs(hr) {
    const s = this.s;
    for (const i of s.items) {
      const d = ITEMS[i.t]; if (i.dirty) this.job(d.use === 'sleep' ? 'clean' : 'clear', { it: i });
      if (i.broken) this.job('fix', { it: i }); else if (d.use && d.use !== 'sleep' && Math.random() < hr * .0035 * this.diff) { i.broken = 1; }
    }
    const want = Math.min(14, 3 + s.guests.length); if (s.t > 7 && s.t < 23 && s.meals < want) { const st = this.rooms.filter(r => r.kind === 'kitchen').flatMap(r => r.its.filter(i => i.t === 'stove' && !i.broken)); if (st.length) { const it = pick(st); if (!this.jobs.some(j => j.type === 'cook' && j.by) || s.staff.filter(w => w.role === 'cook').length > 1) if (!st.some(x => this.jobs.some(j => j.type === 'cook' && j.it === x))) this.job('cook', { it }); } }
    this.localJobs(hr);
    for (const j of this.jobs) j.t += hr;
    this.jobs = this.jobs.filter(j => !(j.g && !s.guests.includes(j.g)));
  }
  people(dt, hr = 0, night = false) {
    const s = this.s; this.stepMe(dt);
    for (const w of s.staff.slice()) this.stepStaff(w, dt, hr, night);
    for (const g of s.guests.slice()) this.stepGuest(g, dt, hr, night);
    if (hr) { const live = s.guests.filter(g => g.bed); if (live.length) s.spec += (live.reduce((a, g) => a + g.loc, 0) / live.length - s.spec) * Math.min(1, hr * .12); }
  }
  // the player: a queue of things to do, like any Sim
  order(o) { if (this.p.queue.length < 6) this.p.queue.push(o); if (this.p.queue.length === 1 && !this.p.act) this.next(); }
  next() {
    const p = this.p, o = p.queue[0]; if (!o) return;
    if (o.job) { if (!this.jobs.includes(o.job) || !this.take(p, o.job)) { p.queue.shift(); this.next(); } return; }
    if (o.to) { if (!this.go(p, [o.to.l * this.N + o.to.z * this.W + o.to.x])) { p.queue.shift(); this.say('You can’t get there from here.'); } else p.act = { walk: 1 }; return; }
    if (o.who) { p.act = { who: o.who, fn: o.fn, n: o.n, p: 0 }; this.go(p, [this.walk[this.tileOf(o.who)] ? this.tileOf(o.who) : this.nearWalk(o.who)]); }
  }
  cancel(i) { const p = this.p; if (i === 0) { this.freeJob(p); p.queue.shift(); this.next(); } else p.queue.splice(i, 1); }
  stepMe(dt) {
    const p = this.p; p.busy = 0; if (!p.act) { if (p.queue.length) this.next(); else { p.mv = 0; if (p.path.length) this.move(p, dt, p.sp); } return; }
    const done = () => { p.act = null; p.queue.shift(); };
    if (p.act.job) { if (this.runJob(p, dt, 1.5)) { if (!p.act) p.queue.shift(); } return; }
    if (p.act.walk) { if (this.move(p, dt, p.sp)) done(); return; }
    const w = p.act.who; if (!this.alive(w)) return done();
    if (Math.hypot(w.x - p.x, w.z - p.z) < 1.5 && w.l === p.l && !p.ride) { p.path = []; p.mv = 0; p.busy = 1; p.a = Math.atan2(w.x - p.x + .01, w.z - p.z); p.act.p += dt; w.held = .4; if (p.act.p > .8) { const f = p.act.fn; done(); f(w); } return; }
    if (this.move(p, dt, p.sp)) { p.act.try = (p.act.try || 0) + 1; if (p.act.try > 12 || !this.go(p, [this.walk[this.tileOf(w)] ? this.tileOf(w) : this.nearWalk(w)])) done(); }
  }
  stepStaff(w, dt, hr, night) {
    const tr = this.h.staff[w.tr], s = this.s; w.busy = 0; w.boost = Math.max(0, w.boost - hr);
    if (w.held > 0) { w.held -= dt; w.mv = 0; return; }
    if (w.act && w.act.job) { w.energy = Math.max(0, w.energy - hr * 5.2 * this.diff * (this.h.id === 'paris' ? 1.35 : 1)); this.runJob(w, dt, tr[4] * w.skill * (w.energy < 25 ? .55 : 1) * (w.boost ? 1.35 : 1) * (this.h.id === 'paris' ? this.headBonus(w) : 1)); return; }
    if (w.act && w.act.rest) { if (!this.move(w, dt, 2.4)) return; w.lying = 1; w.energy = Math.min(100, w.energy + hr * w.act.rest); if (w.energy > 92) { w.act = null; w.lying = 0; } return; }
    w.lying = 0;
    if (w.energy < 22 && s.open) { const b = this.rooms.filter(r => r.kind === 'staffroom').flatMap(r => r.its.filter(i => i.t === 'bunk')); const it = b.length && pick(b); if (it && this.go(w, this.beside(it))) { w.act = { rest: 26 }; return; } w.act = { rest: 9 }; w.path = []; w.mood = Math.max(0, w.mood - 4); return; }
    if (s.L.strike && w.energy < 60) { this.move(w, dt, 2); return; }
    let best = null, bs = 1e9; for (const j of this.jobs) if (!j.by && Sim.ROLE[j.type].includes(w.role) && !(j.bad && j.bad[w.id])) { const pr = Sim.ROLE[j.type].indexOf(w.role) * 8 - j.t * 3, pos = j.it || j.g || j.pos || this.desk, d = Math.hypot(pos.x - w.x, pos.z - w.z) + Math.abs((pos.l || 0) - w.l) * 6 + pr; if (d < bs) { bs = d; best = j; } }
    if (best) { if (!this.take(w, best)) (best.bad = best.bad || {})[w.id] = 1; return; }
    if (this.move(w, dt, 1.6)) { w.idle = (w.idle || 0) - dt; if (w.idle <= 0) { w.idle = rnd(3, 9); if (w.role === 'host') this.go(w, [this.id(this.desk.l, this.desk.x, this.desk.z - 1)]); else this.roam(w, 4); } }
  }
  headBonus(w) { const d = this.s.L.heads || {}; return Object.values(d).includes(w.id) ? 1.3 : 1; }
  queuePain(g, dt) { g.bonus = Math.max(-45, g.bonus - dt * .12 * this.diff); if (this.h.id === 'newyork') g.loc = Math.max(0, g.loc - dt * 1.1); }

  stepGuest(g, dt, hr, night) {
    const s = this.s, D = this.diff; g.busy = 0; if (g.held > 0) { g.held -= dt; g.mv = 0; return; }
    if (g.away) { this.awayTick(g, dt, hr); return; }
    if (hr && g.st !== 'arrive' && g.st !== 'leaving') {
      const lying = g.lying ? 1 : 0; g.sleep = clamp(g.sleep + hr * (lying ? 13 : -4.2), 0, 100); g.food = clamp(g.food - hr * (lying ? 1.5 : 6.2 * (.85 + D * .15)), 0, 100); g.fun = clamp(g.fun - hr * (lying ? 0 : 5.5 * (.85 + D * .15)), 0, 100);
      g.loc = clamp(g.loc + hr * this.localRate(g, lying), 0, 100);
      const low = Math.min(g.food, g.fun, g.loc, g.sleep), avg = (g.food + g.fun + g.loc + g.sleep) / 4, r = this.roomOf(g), tgt = clamp(28 + avg * .42 + low * .16 + (r ? (r.q - 2) * 5 : 0) + g.bonus - (s.rate - 1) * 14, 0, 100);
      g.bonus -= g.bonus * Math.min(1, hr * .07 * D);
      g.mood += (tgt - g.mood) * Math.min(1, hr * .8);
      if (g.st === 'in' && !lying && !night) { g.askT -= hr; if (!g.ask && g.askT < 0 && s.t > 9 && s.t < 22) { if (g.story) { if (s.storyStep < 3) g.ask = { story: s.storyStep, left: 9 }; } else g.ask = { i: Math.random() * 4 | 0, left: 3.4 / D }; } if (g.ask) { g.ask.left -= hr; if (g.ask.left < 0 && !g.story) { g.ask = null; g.askT = rnd(4, 8); this.cheer(g, -7); s.asked++; } } }
      if (g.mood < 14 && g.st === 'in' && !g.story) { this.say(g.name + ' has walked out.', 'bad'); s.rep = clamp(s.rep - .12, 1, 5); s.today.lost++; g.st = 'leaving'; g.act = null; g.ask = null; this.go(g, [this.tileOf(this.gate)]); }
    }
    switch (g.st) {
      case 'arrive': { const k = this.queueOf(g), q = this.queueTile(k); if (!g.act) { this.go(g, [q]); g.act = { q }; } if (this.move(g, dt, 2.2)) { if (g.act.q !== q) g.act = null; else { g.wait += dt; if (k === 0) { g.a = Math.PI; g.st = 'desk'; } } } if (g.wait > 70) this.giveUp(g); break; }
      case 'desk': g.mv = 0; g.a = Math.PI; g.wait += dt; if (this.h.id === 'newyork' && g.wait > 10) g.loc = Math.max(0, g.loc - dt * .5); if (this.freeBeds().length) this.job('desk', { g }); if (g.wait > 95 / D && !this.jobs.some(j => j.g === g && j.by)) this.giveUp(g); break;
      case 'in': this.live(g, dt, hr, night); break;
      case 'leaving': if (this.move(g, dt, 2.4) && !g.ride) { g.st = 'gone'; s.guests.splice(s.guests.indexOf(g), 1); this.emit('people'); } break;
      case 'room': g.bed = null; g.st = 'arrive'; g.act = null; break;
    }
  }
  giveUp(g) { this.say(g.name + ' gave up waiting at the desk.', 'bad'); const s = this.s; s.rep = clamp(s.rep - .06, 1, 5); s.today.lost++; g.st = 'leaving'; if (g.story) { s.storyIn = 0; } this.dropJobs(j => j.g === g); this.go(g, [this.tileOf(this.gate)]); }
  queueOf(g) { return this.s.guests.filter(o => o !== g && (o.st === 'desk' || (o.st === 'arrive' && o.id < g.id))).length; }
  queueTile(k) { const d = this.desk; const base = this.id(d.l, d.x, d.z + 1); if (!k) return base; const c = []; for (let r = 1; r < 5; r++) for (let x = -r; x <= r; x++) for (let z = 1; z <= r + 1; z++) { const n = this.id(d.l, d.x + x, d.z + z), ch = this.at(d.l, d.x + x, d.z + z); if (/[.,]/.test(ch) && this.walk[n] && n !== base && !c.includes(n)) c.push(n); } return c[(k - 1) % Math.max(1, c.length)] ?? base; }
  roomOf(g) { const b = g.bed && this.s.items.find(i => i.id === g.bed); return b && this.byPlot[b.p]; }
  release(g) { if (g.act && g.act.it) g.act.it.by = Math.max(0, (g.act.it.by || 1) - 1); g.act = null; g.lying = 0; g.sit = 0; }
  live(g, dt, hr, night) {
    const s = this.s; if (s.day >= g.leave && s.t > 8 && !g.act && !g.ask && !s.L.shut) return this.checkOut(g);
    if (!g.act) {
      if (g.waitT > 0) { g.waitT -= dt; this.move(g, dt, 1.4); return; }
      const bed = s.items.find(i => i.id === g.bed); if (!bed) { g.st = 'arrive'; return; }
      if (s.t >= 21.8 || s.t < 6.5 || g.sleep < 18) { if (this.go(g, this.beside(bed))) g.act = { it: bed, use: 'sleep', p: 0 }; else g.waitT = 2; return; }
      const wants = [['eat', g.food], ['fun', g.fun + 4], ['loc', g.loc + 2]].filter(w => w[1] < 82).sort((a, b) => a[1] - b[1]);
      for (const [use, v] of wants) { const it = this.findItem(g, use); if (it) { it.by = (it.by || 0) + 1; g.act = { it, use, p: 0 }; this.guestRoute(g, it); return; } if (use === 'eat' && v < 40 && !g.hungry) { g.hungry = 1; this.cheer(g, -4); } }
      g.waitT = rnd(1.5, 4); this.roam(g, 6); return;
    }
    const A = g.act, it = A.it; if (!s.items.includes(it) || (it.broken && A.use !== 'sleep')) return this.release(g);
    if (!this.move(g, dt, 2.1)) return; if (g.lostWalk) { g.lostWalk = 0; if (!this.go(g, this.beside(it))) this.release(g); return; }
    A.p += hr; g.busy = 1; const cx = it.x + (this.dims(it)[0] - 1) / 2, cz = it.z + (this.dims(it)[1] - 1) / 2; g.a = Math.atan2(cx - g.x + .01, cz - g.z); const q = 1 + ((this.byPlot[it.p] || { q: 2 }).q - 2) * .15;
    if (A.use === 'sleep') { g.lying = 1; if (s.t >= 7.2 && s.t < 21 && g.sleep > 80) this.release(g); }
    else if (A.use === 'eat') { if (!A.fed) { if (s.meals > 0 || it.t === 'patisserie') { if (it.t !== 'patisserie') s.meals--; A.fed = 1; A.p = 0; } else if (A.p > 1) { this.cheer(g, -5); this.release(g); g.waitT = 6; } } else { g.sit = 1; g.food = clamp(g.food + hr * 75 * q, 0, 100); g.hungry = 0; if (A.p > .75) { this.gain((9 + this.byPlotQ(it) * 2) * this.costK * g.n ** .5, it); if (it.t !== 'patisserie' && Math.random() < .7) it.dirty = 1; this.release(g); } } }
    else { const v = A.use === 'fun' ? 'fun' : 'loc'; g.sit = /sofa|chair|onsen|basin|tub|sunbed|daybed/.test(it.t) ? 1 : 0; g[v] = clamp(g[v] + hr * 42 * q, 0, 100); if (A.use === 'loc') g.fun = clamp(g.fun + hr * 10, 0, 100); if (A.p > 1.1) { const till = ITEMS[it.t].till; if (till) this.gain(till * this.costK, it); this.release(g); } }
  }
  byPlotQ(it) { return (this.byPlot[it.p] || { q: 2 }).q; }
  findItem(g, use) {
    const own = this.roomOf(g); let best = null, bs = 1e9;
    for (const it of this.s.items) { const d = ITEMS[it.t]; if (d.use !== use || it.broken || it.dirty) continue; const cap = use === 'eat' ? 1 : it.t === 'bar' || it.t === 'onsen' || it.t === 'basin' || d.w * d.d > 1 ? 2 : 1; if ((it.by || 0) >= cap) continue; const r = this.byPlot[it.p]; if (r && r.kind === 'bedroom' && r !== own) continue; if (this.floodedAt(it.l, it.x, it.z)) continue; if (this.h.id === 'desert' && use === 'loc' && it.t === 'telescope' && this.s.t < 17) continue; if (g.last === it.id && use !== 'eat' && Math.random() < .5) continue; const sc = Math.hypot(it.x - g.x, it.z - g.z) + Math.abs(it.l - g.l) * 5 - (r ? r.q : 1) * 3 + rnd(5); if (sc < bs && this.beside(it).length) { bs = sc; best = it; } }
    if (best) g.last = best.id; return best;
  }
  checkOut(g) {
    const s = this.s; g.st = 'leaving'; g.ask = null; const good = g.mood >= 50; this.gain(g.rate * g.nights * (g.mood < 35 ? .6 : 1), g); if (g.mood > 68) this.gain(g.rate * .22, g);
    const stars = clamp(Math.round((g.mood / 100 * 4.6 + .7) * 2) / 2, 1, 5); s.stars.push(stars); s.rep = clamp(s.rep + (stars - s.rep) * (.095 - this.i * .001) * (g.type === 0 && this.h.id === 'riviera' ? 1.8 : 1), 1, 5); s.today.out++; if (good) { s.served++; s.today.served++; }
    const bed = s.items.find(i => i.id === g.bed); if (bed) bed.dirty = 1; g.bed = null; this.dropJobs(j => j.g === g); this.go(g, [this.tileOf(this.gate)]); this.emit('review', g, stars); this.emit('people');
  }
  // ---------- talking to people
  answer(g, i) { // guest request or story question
    const s = this.s, a = g.ask; if (!a) return null; let ok;
    if (a.story !== undefined) { ok = this.h.story.asks[a.story][i + 1][1]; s.storyStep++; s.storyMood += ok; g.ask = null; g.askT = 1.2; this.cheer(g, ok ? 14 : -6); return { ok, story: 1 }; }
    const tag = this.h.asks[a.i][i + 1][1], T = this.T(g), like = T[1].includes(tag), hate = T[2].includes(tag); g.ask = null; g.askT = rnd(4.5, 9); s.asked++;
    if (like) { s.right++; this.cheer(g, 11); g.loc = clamp(g.loc + 10, 0, 100); this.gain(8 * this.costK, g); } else this.cheer(g, hate ? -9 : 1); g.clue |= 1 << TAGKEYS.indexOf(tag); return { ok: like, hate, tag };
  }
  chat(g, kind) { // player starts a conversation
    const T = this.T(g), s = this.s; if (g.chatDay === s.day + kind) return 'You’ve already done that with them today.'; g.chatDay = s.day + kind; g.bond++; s.chat++;
    if (kind === 'chat') { const un = T[1].filter(t => !(g.clue & 1 << TAGKEYS.indexOf(t))); g.fun = clamp(g.fun + 10, 0, 100); this.cheer(g, T[1].includes('solo') ? -2 : 3); if (this.h.id === 'paris') g.loc = clamp(g.loc + 22, 0, 100); if (un.length) { const t = un[0]; g.clue |= 1 << TAGKEYS.indexOf(t); return g.name + ' cares about ' + TAGS[t] + '.'; } return g.name + ' is glad you stopped by.'; }
    if (kind === 'treat') { this.pay(Math.round(12 * this.costK)); g.food = clamp(g.food + 18, 0, 100); g.loc = clamp(g.loc + 14, 0, 100); this.cheer(g, T[1].includes('care') || T[1].includes('lux') ? 8 : 4); return g.name + ' is touched.'; }
    this.cheer(g, g.bonus < 0 ? 9 : 1); return g.bonus < 0 ? g.name + ' accepts, mostly.' : g.name + ' isn’t sure what you’re sorry for.';
  }
  coach(w, kind) { // praise, rest, train or tip: each trait has its own favourite
    const s = this.s, tr = this.h.staff[w.tr]; if (w.coachDay === s.day) return w.name + ' has had enough attention for today.'; w.coachDay = s.day; const like = tr[2] === kind, hate = tr[3] === kind; let r = like ? 22 : hate ? -12 : 7;
    if (kind === 'tip') { this.pay(Math.round(20 * this.costK)); } if (kind === 'rest') { w.energy = Math.min(100, w.energy + 45); } if (kind === 'train') { w.skill = Math.min(1.7, w.skill + (like ? .14 : .07)); w.energy = Math.max(0, w.energy - 8); } if (kind === 'praise') w.boost = 4;
    w.mood = clamp(w.mood + r, 0, 100); this.fx.push({ x: w.x, z: w.z, l: w.l, s: r > 0 ? '♥' : '✕', bad: r < 0, life: 1.3 }); return like ? w.name + ' lights up. That’s exactly what they needed.' : hate ? w.name + ' didn’t like that at all.' : w.name + ' nods.';
  }
  save() { const s = this.s; return JSON.parse(JSON.stringify({ ...s, guests: s.guests.filter(g => g.st !== 'leaving' && g.st !== 'gone').map(g => ({ ...g, act: null, path: [], ride: null, lying: 0, away: null, st: g.st === 'desk' ? 'arrive' : g.st })), staff: s.staff.map(w => ({ ...w, act: null, path: [], ride: null, lying: 0 })), items: s.items.map(i => ({ ...i, by: 0 })) })); }
}
const TAGKEYS = Object.keys(TAGS);
