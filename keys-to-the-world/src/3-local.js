// What makes each hotel its own problem: one speciality need, one daily decision and one crisis per hotel.
// morning panels are plain data: { title, text, rows: [{ label, opts: [[text, value]], v }], ok(values) }
const LOCAL = {
  alpine: {
    init: L => Object.assign(L, { out: -2, wood: 14 }),
    morning(S, s, L) { L.out = -1 - s.day * 1.1 - (s.day === 8 || s.day === 9 ? 11 : 0); L.shut = s.day === 8 ? 1 : 0; },
    panel: (S, s, L) => s.day === 8 || s.day === 9 ? { title: 'The road is closed', text: `${Math.round(L.out)}°C outside. ${L.wood | 0} logs in the shed, and no deliveries today.`, rows: [] } : { title: 'The woodshed', text: `${Math.round(L.out)}°C outside. ${L.wood | 0} logs left. Each hearth burns about four logs a day.`, rows: [{ label: 'Order logs', opts: [['None', 0], ['10', 10], ['25', 25], ['50', 50]], v: 1, price: v => v * 2.2 }], ok: v => { S.pay(Math.round(v[0] * 2.2 * S.costK)); L.wood += v[0]; } },
    temp(S, l, x, z) { const c = S.at(l, x, z), L = S.s.L; let t = L.out + 17 - l * 1.6; if (/[A-Z]/.test(c)) { const r = S.byPlot[c]; if (r) for (const i of r.its) { if (i.t === 'hearth' && i.fuel > 0) t += 11; if (ITEMS[i.t].warm) t += ITEMS[i.t].warm; } } else { t += Math.min(8, S.s.items.filter(i => i.t === 'hearth' && i.fuel > 0 && i.l === l).length * 2.6); } return t; },
    rate: (S, g) => { const t = LOCAL.alpine.temp(S, g.l, Math.round(g.x), Math.round(g.z)); return t > 17 ? 5 : -(18 - t) * .55; },
    tick(S, dt, hr) { for (const i of S.s.items) if (i.t === 'hearth') i.fuel = Math.max(0, i.fuel - hr * .55); },
    jobs(S) { for (const i of S.s.items) if (i.t === 'hearth' && i.fuel < 2 && S.s.L.wood >= 1) S.job('stoke', { it: i }); },
    did(S, j) { if (j.type === 'stoke' && S.s.L.wood > 0) { S.s.L.wood = Math.max(0, S.s.L.wood - 2); j.it.fuel = 5; } },
    status: (S, s, L) => [['Outside', Math.round(L.out) + '°'], ['Logs', L.wood | 0, L.wood < 8]],
    effect: (S, n) => { S.s.L.wood += n; }
  },
  budapest: {
    init: L => Object.assign(L, { plans: [], sky: 0, boat: 0 }),
    morning(S, s, L) { L.sky = s.day === 8 ? 2 : pick([0, 0, 1]); L.plans = []; L.late = rnd() < .25 + L.sky * .3 ? rnd(.4, .6 + L.sky * .6) : 0; },
    panel(S, s, L) {
      const gs = s.guests.filter(g => g.st === 'in' && g.leave > s.day - 1).slice(0, 4); if (!gs.length) return { title: 'No tours today', text: 'Once guests have checked in, you’ll plan their days here each morning.', rows: [] };
      const G = [['No guide', 0], ['Student', 8], ['Showman', 22], ['Historian', 40]];
      return { title: 'Plan the day', text: `The river is ${['calm', 'choppy', 'in flood'][L.sky]}. ${['Boats should run to time.', 'Boats may run late.', 'Boats will run very late.'][L.sky]} Leave time to walk back over the bridge before dinner.`, plan: 1,
        rows: gs.flatMap(g => [{ label: `${g.name}, ${S.T(g)[0].toLowerCase()}`, head: 1, opts: G.map((x, i) => [x[0], i]), v: 0, price: v => G[v][1] }, { label: 'Boat', opts: [['None', 0], ['16:00', 16], ['18:00 sunset', 18], ['20:00', 20]], v: 0 }, { label: 'Dinner', opts: [['19:00', 19], ['20:30', 20.5], ['21:30', 21.5]], v: 1 }]),
        ok: v => { gs.forEach((g, i) => { const [a, b, c] = v.slice(i * 3, i * 3 + 3); S.pay(Math.round(G[a][1] * S.costK)); if (a || b) L.plans.push({ g: g.id, guide: a, boat: b, dinner: c, st: 0 }); }); const cnt = {}; L.plans.forEach(p => p.boat && (cnt[p.boat] = (cnt[p.boat] || 0) + 1)); if (Object.values(cnt).some(n => n > 2)) S.say('The boat holds two parties. Someone will be left on the pier.', 'bad'); } };
    },
    tick(S, dt, hr) {
      const s = S.s, L = s.L; for (const p of L.plans) {
        const g = s.guests.find(q => q.id === p.g); if (!g || g.st !== 'in') { p.st = 9; continue; }
        if (p.st === 0 && s.t > 10.5 && p.guide) { p.st = 1; const want = S.T(g)[1], good = p.guide === 3 ? want.includes('truth') : p.guide === 2 ? want.includes('show') || want.includes('play') : want.includes('care') || want.includes('solo'); g.loc = clamp(g.loc + (good ? 45 : 14), 0, 100); S.cheer(g, good ? 9 : p.guide === 1 ? -3 : -1); S.say(good ? `${g.name} came back from the tour glowing.` : `${g.name} found the tour a poor match.`, good ? '' : 'bad'); }
        if (p.st < 2 && !p.boat) p.st = 4;
        if (p.st < 2 && p.boat && s.t > p.boat - .9) { p.st = 2; S.release(g); g.ask = null; S.go(g, [S.tileOf(S.pier)]); g.away = { pier: 1, plan: p }; }
        if (p.st === 4 && s.t > p.dinner - .1) { p.st = 5; if (p.boat && s.t > p.dinner + .15) S.cheer(g, -1); if (s.meals > 0) { S.cheer(g, 5); g.food = 60; } else { S.cheer(g, -8); S.say(`Dinner for ${g.name} wasn’t ready.`, 'bad'); } }
      }
      const sail = L.plans.filter(p => p.boat && p.st >= 2 && p.st < 4); L.boat = 0; for (const p of sail) if (p.st === 3) L.boat = clamp((s.t - p.boat - L.late) / 1.1, 0, 1);
    },
    away(S, g, dt, hr) {
      const s = S.s, L = s.L, p = g.away.plan; if (g.away.pier) { const there = S.move(g, dt, 2.4); if (s.t >= p.boat + L.late) { const aboard = L.plans.filter(q => q.boat === p.boat && q.st === 3).length; if (there && aboard < 2) { g.away.pier = 0; p.st = 3; g.hide = 1; } else if (s.t > p.boat + L.late + .3) { p.st = 4; g.away = null; S.cheer(g, -10); S.say(`${g.name} missed the boat.`, 'bad'); } } return; }
      if (s.t > p.boat + L.late + 1.1) { p.st = 4; g.away = null; g.hide = 0; g.loc = clamp(g.loc + (p.boat === 18 ? 45 : 26), 0, 100); g.fun = clamp(g.fun + 30, 0, 100); S.cheer(g, p.boat === 18 ? 8 : 4); if (s.t + .45 > p.dinner) { S.cheer(g, -14); p.st = 5; S.say(`The boat ran late, and ${g.name} missed dinner.`, 'bad'); } }
    },
    rate: () => -4.2, status: (S, s, L) => [['River', ['Calm', 'Choppy', 'Flood'][L.sky], L.sky > 1], ['Tours', L.plans.length]], effect: () => {}
  },
  kyoto: {
    init: L => Object.assign(L, { trust: 0, tea: 0, coach: 0 }),
    morning(S, s, L) { L.tea = 0; L.coach = s.day === 8 ? 1 : 0; L.book = Array.from({ length: Math.min(7, 2 + S.bedCount()) }, () => Math.random() * 4 | 0); s.pending = []; },
    panel(S, s, L) { const free = S.bedCount() - s.guests.filter(g => g.leave > s.day).length; return { title: 'Who may stay?', text: `${free} ${free === 1 ? 'bed is' : 'beds are'} free tonight. ${L.coach ? 'The coach party has arrived, so today will be loud. ' : ''}Every guest adds footsteps, and some add more than others. A quiet house with empty rooms can be worth more than a full one.`, rows: L.book.map(t => { const T = S.h.guests[t]; return { label: `${T[0]} · ${T[6] > 1.5 ? 'loud' : T[6] > .6 ? 'soft-spoken' : 'silent'} · pays ${T[5] > 1.3 ? 'very well' : T[5] > 1.05 ? 'well' : 'fairly'}`, opts: [['Turn away', 0], ['Welcome', 1]], v: T[6] < 1 ? 1 : 0 }; }), ok: v => { s.pending = L.book.filter((_, i) => v[i]).map((type, i) => ({ t: 9 + i * .8, type })); if (v.filter(x => !x).length) s.rep = clamp(s.rep + .015, 1, 5); } }; },
    noise(S, l, x, z) { let n = S.s.L.coach ? 1.1 : 0; for (const g of S.s.guests) if (g.st === 'in' && !g.lying) { const d = Math.hypot(g.x - x, g.z - z); if (d < 6) n += S.T(g)[6] * (1 - d / 6) * .55; } for (const w of S.s.staff) if (w.mv && w.tr !== 1 && Math.hypot(w.x - x, w.z - z) < 4) n += .12; for (const i of S.s.items) { const D = ITEMS[i.t], d = Math.hypot(i.x - x, i.z - z); if (d < 4) n += D.loud ? .4 : D.hush ? -.35 : 0; } return Math.max(0, n); },
    rate: (S, g, lying) => lying ? 1 : 1.5 - LOCAL.kyoto.noise(S, g.l, g.x, g.z) * 10, tick() {},
    tea(S, score) { const s = S.s; s.L.tea = 1; for (const g of s.guests) if (g.st === 'in') { g.loc = clamp(g.loc + score * .4, 0, 100); S.cheer(g, score > 75 ? 7 : score > 45 ? 3 : -2); } s.L.trust += score > 75 ? 2 : score > 45 ? 1 : 0; s.spec = clamp(s.spec + score * .12, 0, 100); },
    status: (S, s, L) => [['Trust', L.trust], ['Tea', L.tea ? 'Served' : s.t < 15 ? 'At 15:00' : 'Ready', !L.tea && s.t >= 15]], effect: () => {}
  },
  riviera: {
    init: L => Object.assign(L, { fans: 200, over: 0 }),
    season: d => d < 4 ? 1 : d < 10 ? 1.35 : .62,
    morning(S, s, L) { if (s.day === 8) { const bad = s.staff.filter(w => w.mood < 48); for (const w of bad.slice(0, 2)) { S.fire(w); S.say(`${w.name} has gone to the hotel opposite.`, 'bad'); } if (!bad.length) S.say('Your rival’s offers were read aloud at breakfast. Nobody left.'); } },
    panel(S, s, L) { const f = LOCAL.riviera.season(s.day); return { title: f > 1.2 ? 'High season' : f < 1 ? 'The season is ending' : 'The season opens', text: f > 1.2 ? 'More people want rooms than you have. Some never turn up, so you can sell the same bed twice. If they all arrive, somebody loses.' : f < 1 ? 'The crowds are thinning. High prices will empty the house.' : 'Set your price for today.', rows: [{ label: 'Room price', opts: [['Low', .8], ['Fair', 1], ['High', 1.3], ['Shameless', 1.7]], v: 1 }, { label: 'Sell beyond your beds', opts: [['None', 0], ['+1', 1], ['+2', 2], ['+3', 3]], v: 0 }], ok: v => { s.rate = v[0]; const free = S.bedCount() - s.guests.filter(g => g.leave > s.day).length, want = Math.round(S.bedCount() * f * clamp(1.45 - v[0] * .5, .3, 1.1)); let n = Math.min(want, free + v[1]); for (let i = n; i > 0; i--) if (rnd() < .16) n--; S.planArrivals(Math.max(1, n)); } }; },
    rate: (S, g) => S.at(g.l, Math.round(g.x), Math.round(g.z)) === 's' || g.l === 4 ? 6 : S.s.t > 11 && S.s.t < 16 ? -5.5 : -3.6,
    tick(S, dt, hr) { const s = S.s, L = s.L; if (s.t > 18.6 && s.t < 19.4 && L.gold !== s.day) { L.gold = s.day; let n = 0; for (const g of s.guests) if (g.st === 'in' && (g.l >= 3 || S.s.items.some(i => i.t === 'phototile' && i.l === g.l))) { S.cheer(g, 5); g.loc = clamp(g.loc + 15, 0, 100); n += S.T(g)[0] === 'Influencer' ? 6 : 1; } L.fans += n * 40; if (n) { s.rep = clamp(s.rep + n * .004, 1, 5); S.say(`Golden hour. ${n * 40} new followers.`); } } },
    status: (S, s, L) => [['Season', ['', 'Opening', 'Peak', 'Closing'][s.day < 4 ? 1 : s.day < 10 ? 2 : 3]], ['Queue', S.lift.wait.length, S.lift.wait.length > 4]], effect: () => {}
  },
  marrakech: {
    init: L => Object.assign(L, { seen: {}, water: [1, 1, 1], tank: 6 }),
    morning(S, s, L) { L.tank = s.day === 8 ? 3 : 6; },
    panel: (S, s, L) => ({ title: 'Share out the water', text: `You have ${L.tank} jars today. Showers lift everyone’s mood, the fountain adds wonder, and the kitchen needs one jar to cook.`, budget: L.tank, rows: ['Showers', 'Fountain', 'Kitchen'].map((n, i) => ({ label: n, opts: [['0', 0], ['1', 1], ['2', 2], ['3', 3], ['4', 4]], v: L.tank < 6 ? 1 : 2 })), ok: v => { L.water = v; for (const g of s.guests) S.cheer(g, v[0] * 2.5 - 4); if (!v[2]) S.say('No water for the kitchen. Meals will be scarce.', 'bad'); } }),
    look(S) { const p = S.p, L = S.s.L; let n = 0; for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) { const x = Math.round(p.x) + dx, z = Math.round(p.z) + dz; if (S.at(0, x, z) !== ' ' && !L.seen[z * S.W + x]) { L.seen[z * S.W + x] = 1; n++; } } if (n) S.emit('fog'); },
    way(S, x, z) { let b = 0; for (const i of S.s.items) { const w = ITEMS[i.t].way; if (w && Math.hypot(i.x - x, i.z - z) <= w) b = Math.max(b, 1); } return b; },
    route(S, g) { const s = S.s, turns = g.path.filter((n, i) => { const { l, x, z } = S.un(n); return S.at(l, x, z) === '.' && DIRS.filter(([a, b]) => S.open(l, x, z, a, b)).length > 2 && !LOCAL.marrakech.way(S, x, z); }).length; if (turns && rnd() < Math.min(.75, turns * .1)) { const mid = g.path.slice(0, Math.max(2, g.path.length * rnd(.3, .7) | 0)), e = S.un(mid[mid.length - 1]); const t = { ...e, path: [] }; if (S.roam(t, 7)) { g.path = [...mid, ...t.path]; g.lostWalk = 1; g.lost++; const lim = s.day === 8 ? 1 : 3; if (g.lost <= lim) { g.loc = clamp(g.loc + 13, 0, 100); S.fx.push({ x: g.x, z: g.z, l: 0, s: 'Ooh', life: 1.5 }); } else { g.loc = clamp(g.loc - 9, 0, 100); g.need = 1; S.cheer(g, -3); S.job('find', { g }); } } } },
    rate: (S, g) => { let r = -4.6 + S.s.L.water[1] * .9; for (const i of S.s.items) if (ITEMS[i.t].won && Math.hypot(i.x - g.x, i.z - g.z) < 4) r += ITEMS[i.t].won * 1.4; return r; },
    tick(S) { LOCAL.marrakech.look(S); }, jobs() {},
    did(S, j) { if (j.type === 'find') { j.g.lost = 1; j.g.need = 0; j.g.loc = clamp(j.g.loc + 12, 0, 100); S.cheer(j.g, 5); } },
    status: (S, s, L) => [['Water', L.tank, L.tank < 5], ['Lost', s.guests.filter(g => g.need).length, s.guests.some(g => g.need)]], effect: () => {}
  },
  newyork: {
    init: L => Object.assign(L, { car2: 0 }),
    morning(S, s, L) { L.strike = s.day === 8 ? 1 : 0; S.lift.down = s.day === 8 ? 1 : 0; if (s.day !== 8) return; const tired = s.staff.filter(w => w.energy < 60).length; S.say(tired ? `${tired} of your staff are on strike. Rest them and they’ll return.` : 'Your rested staff voted to work the gala.', tired ? 'bad' : ''); },
    panel: (S, s, L) => ({ title: 'Lift orders for today', text: 'Three passengers to a car. Change the rule at any time from the lift panel.', rows: [{ label: 'Who goes first', opts: [['Longest wait', 0], ['Guests', 1], ['Wait in lobby', 2]], v: S.lift.mode }, { label: 'Room price', opts: [['Low', .85], ['Fair', 1], ['High', 1.25]], v: 1 }, ...(L.car2 ? [] : [{ label: 'Second car', opts: [['Not yet', 0], ['Buy', 1]], v: 0, price: v => v * 420 }])], ok: v => { S.lift.mode = v[0]; s.rate = v[1]; if (v[2]) { S.pay(Math.round(420 * S.costK)); L.car2 = 1; S.lift.cars.push(S.newCar(4)); } } }),
    rate: () => -2.6, tick() {}, status: (S, s, L) => [['Lift queue', S.lift.wait.length, S.lift.wait.length > 3], ['Cars', S.lift.cars.length]], effect: () => {}
  },
  venice: {
    init(L, S) { Object.assign(L, { cond: S.herit.map(() => 25), how: S.herit.map(() => 0), permits: 1, sea: 0, peak: .4 }); },
    height: (s, L) => { const a = Math.max(0, Math.cos((s.t - 18) / 24 * 4 * Math.PI)); return a * L.peak; },
    morning(S, s, L) { L.peak = s.day === 9 ? 1.5 : [.3, .5, .9, .4, 1, .6, .3, 1.1][s.day % 8]; if (s.day % 2) L.permits++; L.next = s.day === 8 ? 1.5 : [.3, .5, .9, .4, 1, .6, .3, 1.1][(s.day + 1) % 8]; },
    panel(S, s, L) { const left = L.cond.map((c, i) => [c, i]).filter(([c, i]) => c < 95 && !L.how[i]); const w = n => n > 1.2 ? 'dangerously high' : n > .75 ? 'high enough to flood the ground floor' : 'low'; return { title: 'Tides and permits', text: `High water comes at 6 in the morning and 6 in the evening. Today it will be ${w(L.peak)}; tomorrow, ${w(L.next)}. Duckboards keep the floor usable. You hold ${L.permits} ${L.permits === 1 ? 'permit' : 'permits'}.`, rows: [...(left.length && L.permits ? [{ label: `Masterpiece ${left[0][1] + 1} of 6 (${Math.round(left[0][0])}% sound)`, opts: [['Leave it', 0], ['Quick repaint', 1], ['Master restorer', 2]], v: 0, price: v => [0, 40, 130][v] }] : []), { label: 'Pumps today', opts: [['Off', 0], ['On', 1]], v: 0, price: v => v * 45 }], ok: v => { const pump = v[v.length - 1]; if (pump) S.pay(Math.round(45 * S.costK)); L.pump = pump; if (v.length > 1 && v[0]) { S.pay(Math.round([0, 40, 130][v[0]] * S.costK)); L.permits--; L.how[left[0][1]] = v[0]; } } }; },
    tick(S, dt, hr) { const s = S.s, L = s.L; L.sea = Math.max(0, LOCAL.venice.height(s, L) - (L.pump ? .3 : 0)); if (L.sea > .7) { for (const i of s.items) if (i.l === 0 && i.p && !i.broken && ITEMS[i.t].use && !S.dry(i.x, i.z) && rnd() < hr * .035) i.broken = 1; } for (let i = 0; i < L.cond.length; i++) if (!L.how[i]) L.cond[i] = Math.max(10, L.cond[i] - hr * .06); if (s.day === 9 && s.t > 19 && !L.candle) { L.candle = 1; const b = s.items.filter(i => i.t === 'duckboard').length + s.items.filter(i => i.t === 'glasslamp').length; if (b >= 4) { S.say('Dinner by candlelight, on duckboards, over the water. People will talk about this for years.'); s.rep = clamp(s.rep + .25, 1, 5); for (const g of s.guests) { S.cheer(g, 15); g.loc = 100; } } else { S.say('The water came in and dinner didn’t. Four duckboards or lamps would have saved the evening.', 'bad'); for (const g of s.guests) S.cheer(g, -10); } } },
    jobs(S) { const L = S.s.L; S.herit.forEach((pos, i) => { if (L.how[i] && L.cond[i] < (L.how[i] > 1 ? 100 : 70)) S.job('restore', { pos, key: i, n: i }); }); },
    did(S, j, a) { if (j.type === 'restore') { const L = S.s.L; L.cond[j.n] = Math.min(L.how[j.n] > 1 ? 100 : 70, L.cond[j.n] + 9 * (a.skill || 1)); if (L.cond[j.n] >= 100) { S.say('A masterpiece is whole again.'); S.s.rep = clamp(S.s.rep + .06, 1, 5); } } },
    rate(S, g) { let r = -4.4; const L = S.s.L; S.herit.forEach((p, i) => { if (p.l === g.l && Math.hypot(p.x - g.x, p.z - g.z) < 6) r += (L.cond[i] - 45) * .11; }); if (g.l === 0 && L.sea > .7 && !S.dry(g.x, g.z)) r -= 6; return r; },
    status: (S, s, L) => [['Water', L.sea > .7 ? 'Flooding' : L.sea > .4 ? 'Rising' : 'Low', L.sea > .7], ['Restored', L.cond.filter(c => c > 69).length + '/6']], effect: (S, n) => { const L = S.s.L; L.cond = L.cond.map(c => clamp(c + n * .4, 0, 100)); }
  },
  desert: {
    init: L => Object.assign(L, { bat: 60, water: 60, food: 24, dust: 0, lights: 1 }),
    morning(S, s, L) { L.storm = s.day === 8 ? 1 : 0; if (L.storm) L.dust = 1; L.truck = s.day === 1 || s.day === 7; },
    panel: (S, s, L) => ({ title: L.truck ? 'The truck is here' : 'The day’s rations', text: `Battery ${L.bat | 0}%, water ${L.water | 0}, food ${L.food | 0}. ${L.truck ? 'It won’t be back for six days.' : 'Lights use power and keep guests awake. Showers use water.'}`, rows: [...(L.truck ? [{ label: 'Food crates', opts: [['0', 0], ['20', 20], ['40', 40]], v: 1, price: v => v * 2 }, { label: 'Water barrels', opts: [['0', 0], ['30', 30], ['60', 60]], v: 1, price: v => v * 1.5 }] : []), { label: 'Lights after dark', opts: [['Bright', 2], ['Dim', 1], ['Stars only', 0]], v: 2 - L.lights }, { label: 'Showers', opts: [['Short', 0], ['Long', 1]], v: 0 }], ok: v => { if (L.truck) { const [f, w] = v.splice(0, 2); S.pay(Math.round((f * 2 + w * 1.5) * S.costK)); L.food += f; L.water += w; } L.lights = v[0]; L.shower = v[1]; if (v[1]) for (const g of s.guests) S.cheer(g, 4); } }),
    tick(S, dt, hr) { const s = S.s, L = s.L, n = t => s.items.filter(i => ITEMS[i.t][t] && !i.broken).length, day = s.t > 7 && s.t < 18; L.bat = clamp(L.bat + hr * ((day ? (2 + n('solar') * 2.6) * (L.dust ? .15 : 1) : 0) - (s.t > 18 || s.t < 6 ? L.lights * 2.6 : .5) - s.guests.length * .16), 0, 100); L.water = clamp(L.water + hr * (.5 + n('tank') * .65 - s.guests.length * (.2 + (L.shower ? .16 : 0))), 0, 60 + n('tank') * 25); L.food = clamp(L.food + hr * n('grow') * .3, 0, 60); if ((L.bat < 1 || L.water < 1) && L.out !== s.day) { L.out = s.day; S.say(L.bat < 1 ? 'The battery is flat. The fridges are off.' : 'The cistern is dry.', 'bad'); for (const g of s.guests) S.cheer(g, -9); } if (L.food < 1 && s.meals > 2) s.meals = 2; },
    jobs(S) { if (S.s.L.dust) for (const i of S.s.items) if (i.t === 'solar' && !i.swept) S.job('sweep', { it: i }); }, did(S, j) { if (j.type === 'sweep') { j.it.swept = 1; if (S.s.items.filter(i => i.t === 'solar').every(i => i.swept)) { S.s.L.dust = 0; S.s.items.forEach(i => i.swept = 0); S.say('The panels are clear.'); } } },
    rate: (S, g, lying) => lying ? 5 - S.s.L.lights * 2.4 : S.s.t > 19 && S.at(g.l, Math.round(g.x), Math.round(g.z)) === ',' ? 6 - S.s.L.lights * 2 : -3.8 - (S.s.L.storm ? 1.5 : 0),
    status: (S, s, L) => [['Power', (L.bat | 0) + '%', L.bat < 20], ['Water', L.water | 0, L.water < 12], ['Food', L.food | 0, L.food < 6]], effect: (S, n) => { const L = S.s.L; L.water = Math.max(0, L.water + n * 2); L.bat = clamp(L.bat + n, 0, 100); }
  },
  paris: {
    init: L => Object.assign(L, { heads: {}, fete: 0 }),
    fam: [['The Beaumonts', 'Paying for everything'], ['The de Rochers', 'Haven’t spoken to the Beaumonts since the vineyard'], ['The ambassador', 'Must sit with someone titled'], ['The countess', 'Titled. Loathes journalists'], ['The press', 'Needs a talkative neighbour'], ['Aunt Odile', 'Talks to anyone, about anyone']],
    judge(v) { let n = 0; const why = [], ch = (ok, t) => { ok ? n++ : why.push(t); }; ch(v[0] !== v[1], 'The Beaumonts and the de Rochers shared a table. A glass was thrown.'); ch(v[2] === v[3], 'The ambassador sat with nobody titled, and noticed.'); ch(v[3] !== v[4], 'The countess was seated beside the press.'); ch(v[4] === v[5], 'The press had nobody to talk to, so they wrote about the soup.'); ch(new Set(v).size === 3, 'One table stood empty.'); return { n, why }; },
    morning(S, s, L) { L.fete = s.day % 3 === 0 || s.day === 9 ? 1 : 0; L.seats = null; },
    panel(S, s, L) { if (L.fete && L.heads.done === s.day) return LOCAL.paris.seating(S, s, L); const st = s.staff.map(w => [`${w.name}, ${S.roleName(w.role).toLowerCase()}`, w.id]); return { title: 'Heads of department', text: 'A head works faster and lifts their own team. Pick someone rested: heads tire like everyone else.', rows: st.length < 2 ? [] : ['Guests', 'Rooms', 'Kitchen'].map((n, i) => ({ label: n, opts: st, v: Math.min(i, st.length - 1) })), ok: v => { L.heads = { a: v[0], b: v[1], c: v[2], done: s.day }; }, then: L.fete ? 1 : 0 }; },
    seating(S, s, L) { return { title: s.day === 9 ? 'The wedding of the century' : 'Tonight’s banquet', text: 'Three tables, six parties. Read them carefully: one bad pairing will be in tomorrow’s papers.', seat: 1, rows: LOCAL.paris.fam.map(f => ({ label: f[0], note: f[1], opts: [['Table 1', 0], ['Table 2', 1], ['Table 3', 2]], v: 0 })), ok: v => { L.seats = v; } }; },
    tick(S) { const s = S.s, L = s.L; if (L.fete && s.t > 20 && L.fdone !== s.day) { L.fdone = s.day; const r = LOCAL.paris.judge(L.seats || [0, 0, 0, 0, 0, 0]), ball = S.rooms.some(q => q.kind === 'special' && q.ok), k = (r.n / 5) * (ball ? 1 : .5) * (s.day === 9 ? 1.6 : 1); S.gain(260 * k * S.costK, S.desk); s.rep = clamp(s.rep + (r.n - 3) * .05, 1, 5); for (const g of s.guests) { g.loc = clamp(g.loc + r.n * 7, 0, 100); S.cheer(g, (r.n - 2) * 3); } for (const w of s.staff) w.energy = Math.max(5, w.energy - 14); S.emit('fete', r, ball); } },
    jobs(S) { for (const g of S.s.guests) if (g.st === 'in' && g.loc < 42 && !g.lying && g.minded !== S.s.day + (S.s.t > 15 ? .5 : 0)) S.job('mind', { g }); },
    did(S, j) { if (j.type === 'mind') { j.g.minded = S.s.day + (S.s.t > 15 ? .5 : 0); j.g.loc = clamp(j.g.loc + 32, 0, 100); S.cheer(j.g, 2); } },
    rate: () => -3.4, status: (S, s, L) => [['Tonight', L.fete ? 'Banquet' : 'Quiet', L.fete && !L.seats], ['Weary staff', s.staff.filter(w => w.energy < 30).length, s.staff.some(w => w.energy < 30)]], effect: () => {}
  },
  sky: {
    init: L => Object.assign(L, { trim: 0, tilt: 0, key: null }),
    morning(S, s, L) { L.wind = s.day === 8 ? 2 : 1; L.book = [0, 1, 2, 3].sort(() => rnd() - .5).slice(0, 3); },
    panel(S, s, L) { if (s.day === 11) return { title: 'Who gets the key?', text: 'Nobody has asked. That may be the point.', rows: [{ label: 'The key goes to', opts: [['The new bellboy', 0], ['Teddy, from New York', 1], ['Margaux Lumière', 2]], v: 0 }], ok: v => { L.key = v[0]; } }; return { title: 'Invite someone back', text: `The hotel leans ${Math.abs(L.tilt) < .15 ? 'neither way' : L.tilt < 0 ? 'to the west' : 'to the east'}. Whom would you like to see again today?`, rows: L.book.map(t => ({ label: S.h.guests[t][0], note: S.h.guests[t][3], opts: [['Not today', 0], ['One', 1], ['Two', 2]], v: 1 })), ok: v => { const free = Math.max(1, S.bedCount() - s.guests.filter(g => g.leave > s.day).length); s.pending = L.book.flatMap((t, i) => Array(v[i]).fill(t)).slice(0, free + 1).map((type, i) => ({ t: 9 + i * .7, type })); } }; },
    tick(S, dt, hr) { const s = S.s, L = s.L; let w = L.trim; for (const i of s.items) w += (i.x + (S.dims(i)[0] - 1) / 2 - 12) * ITEMS[i.t].k * .012; for (const k in s.plots) w += (S.plan[k].cx - 12) * .05; L.tilt += (clamp(w * .5 * L.wind, -2, 2) - L.tilt) * Math.min(1, dt); L.trim *= 1 - Math.min(.5, hr * .012); if (Math.abs(L.tilt) > 1 && rnd() < hr * .25) { const u = pick(s.items.filter(i => ITEMS[i.t].use && ITEMS[i.t].use !== 'sleep')); if (u) { u.broken = 1; S.say('Something slid across the floor and broke. Level the hotel.', 'bad'); } } },
    jobs(S) { if (Math.abs(S.s.L.tilt) > .45) S.job('trim', { pos: { l: 0, x: S.s.L.tilt < 0 ? 15 : 9, z: 6 }, key: 'trim' }); }, did(S, j) { if (j.type === 'trim') S.s.L.trim -= Math.sign(S.s.L.tilt) * .55; },
    rate: (S, g, lying) => (lying ? 1 : -2.4) - Math.max(0, Math.abs(S.s.L.tilt) - .4) * 7, status: (S, s, L) => [['Tilt', Math.abs(L.tilt) < .25 ? 'Level' : (Math.abs(L.tilt) > .9 ? 'Steep ' : '') + (L.tilt < 0 ? 'west' : 'east'), Math.abs(L.tilt) > .45]], effect: () => {}
  }
};
Object.assign(Sim.prototype, {
  loc() { return LOCAL[this.h.id]; },
  localInit() { const L = this.loc(); L.init(this.s.L, this); if (L.look) { this.p = this.gate; L.look(this); } },
  localMorning() { const s = this.s, L = this.loc(); if (this.h.id !== 'riviera' && this.h.id !== 'newyork') s.rate = 1; L.morning(this, s, s.L); if (s.day === this.h.crisis.day) this.emit('crisis', this.h.crisis.now); else if (s.day === this.h.crisis.day - 2) this.emit('crisis', this.h.crisis.warn, 1); },
  localPanel() { return this.loc().panel(this, this.s, this.s.L); },
  localTick(dt, hr, n) { this.loc().tick(this, dt, hr, n); }, localJobs(hr) { (this.loc().jobs || (() => {}))(this, hr); }, localJob(j, a) { (this.loc().did || (() => {}))(this, j, a); },
  localRate(g, lying) { return this.loc().rate(this, g, lying); }, localEffect(n) { this.loc().effect(this, n); }, awayTick(g, dt, hr) { this.loc().away(this, g, dt, hr); },
  hidden(k) { const L = this.s.L; return this.h.id === 'marrakech' && !this.plan[k].t.some(([x, z]) => L.seen[z * this.W + x]); },
  guestRoute(g, it) { if (!this.go(g, this.beside(it))) { this.release(g); g.waitT = 2; return; } if (this.h.id === 'marrakech') LOCAL.marrakech.route(this, g); },
  dry(x, z) { return this.s.items.some(i => ITEMS[i.t].dry && i.l === 0 && this.cells(i).some(c => Math.abs(c[0] - x) < 1.2 && Math.abs(c[1] - z) < 1.2)); },
  floodedAt(l, x, z) { return this.h.id === 'venice' && l === 0 && this.s.L.sea > .7 && !this.dry(x, z); },
  pace(a) { return this.h.id === 'venice' && a.l === 0 && this.s.L.sea > .7 && a !== this.p && !this.dry(a.x, a.z) ? .5 : 1; },
  stepped(a) { if (a === this.p && this.h.id === 'marrakech') LOCAL.marrakech.look(this); }
});
if (typeof module !== 'undefined') module.exports = { Sim, LOCAL };
