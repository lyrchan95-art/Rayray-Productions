import { writeFileSync } from 'node:fs';
import { load, UNIVERSE } from './data.js';
import { bootstrapGap, INVESTED, returnsOf, signal, simulate, stats, tune, VARIANTS } from './engine.js';

const data = await load();
const { first, target, log, runs } = tune(data);
const n = data.dates.length;
const start = first + 1;
const equal = Object.fromEntries(UNIVERSE.map((s) => [s, 1 / UNIVERSE.length]));
const lines = {
  agent: simulate(data, (t) => target[t], first),
  spy: simulate(data, (t) => (t === first ? { SPY: 1 } : undefined), first),
  equal: simulate(data, (t) => ((t - first) % 63 === 0 ? equal : undefined), first),
  untuned: simulate(data, (t) => signal(data.adjClose, t, { window: 63, hold: 3, trend: 50 }), first),
};
const hind = runs.map((r) => stats(r.value, first).sharpe);
const best = hind.indexOf(Math.max(...hind));
lines.hindsight = runs[best];
const yearAgo = data.dates.findIndex((d) => d >= `${+data.dates.at(-1).slice(0, 4) - 1}${data.dates.at(-1).slice(4)}`);
const table = (from) => Object.fromEntries(Object.entries(lines).map(([k, l]) => [k, stats(l.value, from)]));
const years = [...new Set(data.dates.slice(start).map((d) => d.slice(0, 4)))].map((y) => {
  const from = Math.max(first, data.dates.findIndex((d) => d.startsWith(y)) - 1);
  const to = data.dates.findLastIndex((d) => d.startsWith(y));
  return { year: y, ...Object.fromEntries(['agent', 'spy'].map((k) => [k, lines[k].value[to] / lines[k].value[from] - 1])) };
});
const points = [];
for (let t = first; t < n; t++) {
  if (t === first || t === n - 1 || data.dates[t].slice(0, 7) !== data.dates[t + 1].slice(0, 7)) {
    points.push({ d: data.dates[t], agent: lines.agent.value[t] / lines.agent.value[first], spy: lines.spy.value[t] / lines.spy.value[first] });
  }
}
const done = log.filter((l) => l.delivered != null);
const mean = (k) => done.reduce((a, l) => a + l[k], 0) / done.length;
const report = {
  from: data.dates[first], to: data.dates.at(-1), tunings: log.length, switches: log.filter((l) => l.changed).length - 1,
  trades: lines.agent.trades, full: table(first), year: table(yearAgo), yearFrom: data.dates[yearAgo],
  hindsightVariant: VARIANTS[best], current: log.at(-1),
  gap: bootstrapGap(returnsOf(lines.agent.value), returnsOf(lines.spy.value), first),
  promised: mean('promised'), delivered: mean('delivered'), years, points,
};
writeFileSync(new URL('./report.json', import.meta.url), JSON.stringify(report, null, 1));
const p = (v) => `${(v * 100).toFixed(1)}%`;
for (const span of ['full', 'year']) {
  console.log(`\n${span} from ${span === 'full' ? report.from : report.yearFrom} to ${report.to}`);
  console.table(Object.fromEntries(Object.entries(report[span]).map(([k, s]) => [k, { total: p(s.total), yearly: p(s.yearly), vol: p(s.vol), sharpe: s.sharpe.toFixed(2), dip: p(s.dip) }])));
}
const { full, year, points: _, years: ys, ...rest } = report;
console.log(JSON.stringify(rest, null, 1));
console.log(ys.map((y) => `${y.year} ${p(y.agent)} / ${p(y.spy)}`).join('\n'));
