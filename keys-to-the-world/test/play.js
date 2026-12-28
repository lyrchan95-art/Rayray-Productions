// Plays whole hotels without a screen, to check they can be finished and to measure how long they take.
// node test/play.js [hotel] [skill 0..1] [runs]
const fs = require('fs'), path = require('path'), src = ['1-hotels', '2-sim', '3-local'].map(f => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8').replace(/if \(typeof module.*\n/g, '')).join('\n');
const { HOTELS, ITEMS, Sim, LOCAL } = new Function(src + ';return{HOTELS,ITEMS,Sim,LOCAL}')();
function play(i, skill, verbose) {
  const S = new Sim(HOTELS[i], i), s = S.s, h = S.h; let ended = 0, idle = 0, over = 0; const bad = [];
  S.on = { win: () => { ended = 1; }, overtime: () => { over++; }, event: e => S.effect(e[1 + (Math.random() * 2 | 0)][1]), toast: (t, k) => { if (verbose > 1 && k) bad.push(s.day + ' ' + t); } };
  const panel = () => { let p = S.localPanel(), n = 0; while (p && n++ < 2) { if (p.ok) { let v = p.rows.map(r => r.opts[r.v][1]); if (Math.random() < skill) v = smart(p, v); p.ok(v); } p = p.then ? LOCAL.paris.seating(S, s, s.L) : null; } };
  const smart = (p, v) => { switch (h.id) {
    case 'alpine': { const need = S.s.items.filter(x => x.t === 'hearth').length * 5 * (s.day === 7 || s.day === 6 ? 2.4 : 1.3) - s.L.wood; v[0] = need > 25 ? 50 : need > 10 ? 25 : need > 0 ? 10 : 0; break; }
    case 'budapest': { const gs = s.guests.filter(g => g.st === 'in' && g.leave > s.day - 1).slice(0, 4); gs.forEach((g, k) => { const L = S.T(g)[1]; v[k * 3] = L.includes('truth') ? 3 : L.includes('show') || L.includes('play') ? 2 : 1; v[k * 3 + 1] = k < 2 ? 18 : 16; v[k * 3 + 2] = 21.5; }); break; }
    case 'paris': if (p.seat) v = [0, 1, 1, 1, 2, 2]; break;
    case 'venice': if (v.length > 1 && s.cash > 300) v[0] = 2; if (s.L.peak > .8) v[v.length - 1] = 1; break;
    case 'desert': v[v.length - 2] = 0; if (v.length > 2) { v[0] = 40; v[1] = 60; } break;
    case 'riviera': v[0] = s.day > 9 ? 1 : 1.3; v[1] = s.day > 3 && s.day < 10 ? 1 : 0; break;
    case 'newyork': if (v.length > 2 && s.cash > 1400) v[2] = 1; break;
    case 'marrakech': v = s.L.tank < 6 ? [1, 1, 1] : [2, 2, 2]; } return v; };
  const plots = Object.keys(S.plan).sort((a, b) => S.plan[a].l - S.plan[b].l || S.plan[a].price - S.plan[b].price); if (h.id === 'marrakech') for (let k = 0; k < S.N; k++) s.L.seen[k] = 1;
  const add = kind => { const small = plots.filter(k => !s.plots[k]).sort((a, b) => kind === 'dining' || kind === 'lounge' ? S.plan[a].l - S.plan[b].l : S.plan[a].t.length - S.plan[b].t.length); const k = small[0]; if (!k) return 0; const c = S.plan[k].price + S.suggest(kind).reduce((n, t) => n + S.price(t), 0); if (s.cash < c + (s.open ? 160 * S.costK : 0)) return 0; S.buyPlot(k, kind); S.furnish(k); return 1; };
  for (const k of ['kitchen', 'dining', 'bedroom', 'bedroom']) { const p = plots.filter(x => !s.plots[x])[0]; S.buyPlot(p, k); S.furnish(p, k === 'bedroom' ? (h.id === 'alpine' ? ['bed', 'hearth'] : ['bed', 'lamp']) : k === 'dining' ? ['table', 'table', 'table'] : ['stove']); }
  for (const r of ['host', 'housekeeper']) S.hire(s.hire.findIndex(w => w.role === r));
  if (!S.startOpening()) return { fail: S.goals().filter(g => !g.ok).map(g => g.t), cash: s.cash }; panel(); let day = 1, tk = 0;
  const order = ['lounge', 'bedroom', 'staffroom', 'special', 'bedroom', 'bedroom', 'bedroom', 'dining', 'bedroom', 'bedroom'], hire = ['cook', 'bellhop', 'local', 'housekeeper']; let maxLost = 0;
  const dt = .1; while (!ended && s.day < 24) { if (tk > 80000 || (+process.env.CAP && performance.now() > +process.env.CAP)) return { stuck: s.t, day: s.day, open: s.open, jobs: S.jobs.length, me: S.p.queue.length, g: s.guests.length };
    S.tick(dt); tk++;
    if (s.day !== day) { day = s.day; panel(); if (verbose) console.log(`  day ${s.day} act ${s.act} cash ${s.cash} rep ${s.rep.toFixed(2)} spec ${s.spec | 0} beds ${S.bedCount()} staff ${s.staff.length} served ${s.served} right ${s.right}/${s.asked} guests ${s.guests.length} lost ${s.report.lost} moods ${s.guests.map(g => g.mood | 0)}`, bad.splice(0).slice(0, 6).join(' | ')); }
    if (tk % 40) continue;
    if (!S.p.act && Math.random() < .35 + skill * .6) { idle = 0;
      const ask = s.guests.filter(g => g.ask && g.st === 'in' && !g.away); const w = s.staff.find(w => w.coachDay !== s.day && (w.energy < 45 || w.mood < 60));
      if (ask.length) S.order({ who: ask[0], fn: g => { if (!g.ask) return; const o = g.ask.story !== undefined ? S.h.story.asks[g.ask.story].slice(1).map(a => a[1]) : S.h.asks[g.ask.i].slice(1).map(a => S.T(g)[1].includes(a[1])); let c = Math.random() < .3 + skill * .65 ? o.findIndex(Boolean) : Math.random() * 3 | 0; S.answer(g, Math.max(0, c)); } });
      else if (S.jobs.some(j => !j.by)) S.order({ job: S.jobs.filter(j => !j.by).sort((a, b) => b.t - a.t)[0] });
      else if (w && skill > .3) S.order({ who: w, fn: x => S.coach(x, w.energy < 45 ? 'rest' : h.staff[w.tr][2]) });
      else if (s.guests.some(g => g.bed)) S.order({ who: s.guests.find(g => g.bed), fn: g => S.chat(g, 'chat') }); }
    if (tk % 200 === 0) { if (h.id === 'kyoto' && s.t > 15 && !s.L.tea && s.day) LOCAL.kyoto.tea(S, 40 + skill * 50); if (h.id === 'desert') for (const t of ['solar', 'cistern', 'growbed']) { const n = s.items.filter(i => i.t === t).length; if (n < 2 && s.cash > 350 * S.costK) outdoors(S, t); } if (h.id === 'marrakech') for (const t of ['lantern', 'incense']) if (s.items.filter(i => i.t === t).length < 5 && s.cash > 420 * S.costK) outdoors(S, t); if (h.id === 'venice' && s.items.filter(i => i.t === 'duckboard').length < 5 && s.cash > 300 * S.costK) outdoors(S, 'duckboard'); if (h.id === 'sky' && Math.abs(s.L.tilt) > .4) { for (let k = 0; k < 20; k++) { if (!S.place('ballast', 0, s.L.tilt < 0 ? 18 : 6, 6 + (k % 2), 0)) break; if (!S.place('ballast', 0, s.L.tilt < 0 ? 20 + (k % 5) : k % 5, 4 + (k % 6), 0)) break; } }
      if (order.length && add(order[0])) order.shift(); else if (order.length && plots.every(k => s.plots[k])) order.length = 0;
      if (s.act >= 3 && s.cash > 500 * S.costK && S.bedCount() < 6) { const r = S.rooms.filter(q => q.kind === 'bedroom' && q.beds.length < 2).sort((a, b) => S.plan[b.k].t.length - S.plan[a.k].t.length)[0]; if (r && !S.furnish(r.k, ['bed'])) { const x = r.its.find(i => !ITEMS[i.t].use && !ITEMS[i.t].rug && !ITEMS[i.t].fuel) || r.its.find(i => i.t === 'sofa' || i.t === 'chair'); if (x) S.sell(x); } }
      if (hire.length && s.cash > 260 * S.costK && s.staff.length < S.bedCount() + 1) { const k = s.hire.findIndex(w => w.role === hire[0]); if (k >= 0) { S.hire(k); hire.shift(); } }
      if (s.act >= 2 && s.cash > 620 * S.costK) { const r = S.rooms.filter(q => q.kind === 'bedroom').sort((a, b) => a.q - b.q)[0]; if (r && r.q < 3.6) S.furnish(r.k, ['rug', 'art', h.items.find(t => ITEMS[t].b > 5 && !ITEMS[t].use) || 'plant', 'sofa'].filter(t => !r.its.some(i => i.t === t)).slice(0, 2)); } } }
  return { won: ended, day: s.day, min: +(s.played / 60).toFixed(1), rep: +s.rep.toFixed(2), cash: s.cash, earned: s.earned, served: s.served, over, loans: s.loans, spec: s.spec | 0, open: ended ? '' : S.goals().filter(g => !g.ok).map(g => g.t + ' ' + (+g.now).toFixed(1) + '/' + g.goal).join('; ') };
}
function outdoors(S, t) { for (let k = 0; k < 60; k++) { const x = Math.random() * S.W | 0, z = Math.random() * S.D | 0; if (/[.,s]/.test(S.at(0, x, z)) && S.at(0, x, z) !== ' ' && !S.place(t, 0, x, z, 0)) return; } }
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : null, skill = +(process.argv[3] ?? .7), runs = +(process.argv[4] || 1);
HOTELS.forEach((h, i) => { if (only && h.id !== only) return; for (let r = 0; r < runs; r++) { const o = play(i, skill, +(process.argv[5] || 0)); console.log(h.id.padEnd(10), o.won ? 'won ' : 'NOT ', 'min', o.min, 'rep', o.rep, 'cash', o.cash, 'spec', o.spec, 'loans', o.loans, o.open || o.stuck || o.fail || ''); } });
