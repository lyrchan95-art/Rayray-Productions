import test from 'node:test';
import assert from 'node:assert/strict';
import { UNIVERSE, parseChart } from '../agent/data.js';
import { advance, begin, view } from '../agent/daily.js';
import { rebalance, signal, simulate, tune, VARIANTS } from '../agent/engine.js';

function fake(n, seed = 1) {
  let x = seed;
  const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 2 ** 32 - 0.5; };
  const adjOpen = {}; const adjClose = {};
  for (const s of UNIVERSE) {
    let p = 100;
    adjOpen[s] = []; adjClose[s] = [];
    for (let i = 0; i < n; i++) { adjOpen[s].push(p *= 1 + rand() * 0.01); adjClose[s].push(p *= 1 + rand() * 0.02 + 0.0002); }
  }
  return { dates: Array.from({ length: n }, (_, i) => String(i)), adjOpen, adjClose };
}
const cut = (d, n) => ({
  dates: d.dates.slice(0, n),
  ...Object.fromEntries(['adjOpen', 'adjClose'].map((k) => [k, Object.fromEntries(UNIVERSE.map((s) => [s, d[k][s].slice(0, n)]))])),
});

test('no peeking: decisions do not change when the future is removed', () => {
  const data = fake(2000);
  const full = tune(data).target;
  for (const n of [1600, 1733, 1999]) assert.deepEqual(tune(cut(data, n)).target, full.slice(0, n));
});

test('orders fill at the next open, not the deciding close', () => {
  const data = fake(3);
  for (const s of UNIVERSE) { data.adjOpen[s] = [100, 200, 200]; data.adjClose[s] = [100, 200, 400]; }
  const { value } = simulate(data, (t) => (t === 0 ? { SPY: 0.5 } : undefined));
  assert.ok(Math.abs(value[1] - 1) < 0.001);
  assert.ok(Math.abs(value[2] - 1.5) < 0.001);
});

test('rebalance pays costs, never borrows, and exits fully', () => {
  const book = { cash: 1000, qty: {} };
  rebalance(book, { SPY: 0.6, QQQ: 0.4 }, { SPY: 10, QQQ: 20 });
  assert.ok(book.cash >= -1e-9);
  const worth = book.cash + book.qty.SPY * 10 + book.qty.QQQ * 20;
  assert.ok(worth < 1000 && worth > 999);
  rebalance(book, {}, { SPY: 10, QQQ: 20 });
  assert.deepEqual(book.qty, {});
});

test('signal holds cash in a falling market', () => {
  const close = Object.fromEntries(UNIVERSE.map((s) => [s, Array.from({ length: 300 }, (_, i) => 400 - i)]));
  assert.deepEqual(signal(close, 299, VARIANTS[0]), {});
});

test("today's unfinished bar and empty rows are dropped", () => {
  const t = Date.parse('2026-12-30T14:30:00Z') / 1000;
  const json = { chart: { result: [{ meta: { symbol: 'SPY', currentTradingPeriod: { regular: { start: t, end: t + 23400 } } },
    timestamp: [t - 172800, t - 86400, t], indicators: { quote: [{ open: [1, null, 3], close: [2, null, 4] }], adjclose: [{ adjclose: [1, null, 4] }] } }] } };
  assert.deepEqual([...parseChart(json, (t + 60) * 1000).bars.keys()], ['2026-12-28']);
  assert.deepEqual([...parseChart(json, (t + 30000) * 1000).bars.keys()], ['2026-12-28', '2026-12-30']);
  assert.deepEqual(parseChart(json, (t + 30000) * 1000).bars.get('2026-12-28'), { o: 1, c: 2, ao: 0.5, ac: 1 });
});

test('forward run: fills at the next open, credits dividends, survives reruns and missed days', () => {
  const dates = ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'];
  const same = (v) => Object.fromEntries(UNIVERSE.map((s) => [s, dates.map((_, i) => v + i)]));
  const all = { dates, open: same(100), close: same(100.5), dividends: { SPY: { '2027-01-04': { amount: 1 } } }, splits: {} };
  const upTo = (n) => ({ ...all, dates: dates.slice(0, n) });
  const plan = { target: [{ SPY: 0.5 }, undefined, undefined, {}, undefined, undefined, undefined, { SPY: 1 }], log: [{ variant: {}, date: 'x' }] };
  const start = () => begin(upTo(2), plan);
  assert.deepEqual(start().sessions, dates.slice(2, 7)); // skips New Year's Day and the weekend
  assert.equal(view(start(), upTo(2), plan).orders[0].notional, '500.00');

  const caughtUp = advance(start(), all, plan);
  const daily = start();
  for (let n = 3; n <= dates.length; n++) { advance(daily, upTo(n), plan); advance(daily, upTo(n), plan); }
  assert.deepEqual(daily, caughtUp);
  assert.equal(daily.days.length, 5);
  assert.deepEqual(daily.fills.map((f) => [f.side, f.date, f.price]), [['buy', '2026-12-31', 102], ['sell', '2027-01-05', 104]]);
  const q = 500 / 102;
  assert.ok(Math.abs(daily.book.cash - (500 - 0.25 + q + q * 104 * (1 - 0.0005))) < 1e-9);
  const v = view(daily, all, plan);
  assert.equal(v.week.over, true);
  assert.equal(v.curve.length, 6);
});
