import { UNIVERSE } from './data.js';

export const COST = 0.0005;
export const INVESTED = 0.95;
const MIN_TRADE = 0.02; // ignore drifts under 2% of the account
export const RETUNE = 63;
export const LOOKBACK = 1260;
export const HURDLE = 0.1;
const YEAR = 252;

const GRID = { window: [21, 63, 126, 252], hold: [2, 3], trend: [50, 200], every: [1, 5, 21] };
const KEYS = Object.keys(GRID);
export const VARIANTS = GRID.window.flatMap((window) => GRID.hold.flatMap((hold) =>
  GRID.trend.flatMap((trend) => GRID.every.map((every) => ({ window, hold, trend, every })))));
const steps = (a, b) => KEYS.reduce((n, k) => n + Math.abs(GRID[k].indexOf(a[k]) - GRID[k].indexOf(b[k])), 0);
const NEIGHBOURS = VARIANTS.map((a) => VARIANTS.flatMap((b, j) => (steps(a, b) <= 1 ? [j] : [])));

/** Target weights from closes up to and including day t. Undefined while there is too little history. */
export function signal(close, t, { window, hold, trend }) {
  if (t < Math.max(window, trend - 1)) return undefined;
  const picks = UNIVERSE.map((s) => {
    const c = close[s];
    let sum = 0;
    for (let i = t - trend + 1; i <= t; i++) sum += c[i];
    return { s, m: c[t] / c[t - window] - 1, up: c[t] > sum / trend };
  }).filter((x) => x.up && x.m > 0).sort((a, b) => b.m - a.m).slice(0, hold);
  return Object.fromEntries(picks.map((p) => [p.s, INVESTED / hold]));
}

/** Move a book to target weights at the given prices: sells first, never on margin. Shared by backtest and paper run. */
export function rebalance(book, weights, price) {
  const equity = book.cash + Object.entries(book.qty).reduce((v, [s, q]) => v + q * price[s], 0);
  const fills = [];
  const trade = (s, dollars, qty) => {
    book.cash -= dollars + Math.abs(dollars) * COST;
    book.qty[s] = (book.qty[s] ?? 0) + qty;
    if (Math.abs(book.qty[s]) < 1e-9) delete book.qty[s];
    fills.push({ symbol: s, side: qty > 0 ? 'buy' : 'sell', qty: Math.abs(qty), price: price[s] });
  };
  const buys = [];
  for (const s of new Set([...Object.keys(book.qty), ...Object.keys(weights)])) {
    const have = (book.qty[s] ?? 0) * price[s];
    const gap = equity * (weights[s] ?? 0) - have;
    if (!weights[s]) trade(s, -have, -book.qty[s]);
    else if (Math.abs(gap) < MIN_TRADE * equity) continue;
    else if (gap < 0) trade(s, gap, gap / price[s]);
    else buys.push([s, gap]);
  }
  for (const [s, gap] of buys) {
    const dollars = Math.min(gap, book.cash / (1 + COST));
    if (dollars > 0) trade(s, dollars, dollars / price[s]);
  }
  return fills;
}

/** targetAt(t) is asked after the close of day t; its answer trades at the open of day t+1. */
export function simulate(data, targetAt, from = 0) {
  const book = { cash: 1, qty: {} };
  const n = data.dates.length;
  const value = new Float64Array(n).fill(1);
  let pending;
  let trades = 0;
  for (let t = from; t < n; t++) {
    if (pending) {
      trades += rebalance(book, pending, Object.fromEntries(UNIVERSE.map((s) => [s, data.adjOpen[s][t]]))).length;
    }
    let v = book.cash;
    for (const s in book.qty) v += book.qty[s] * data.adjClose[s][t];
    value[t] = v;
    pending = targetAt(t);
  }
  return { value, trades };
}

export const returnsOf = (value) => value.map((v, i) => (i ? v / value[i - 1] - 1 : 0));

function sharpe(r, from, to) {
  let sum = 0;
  let sq = 0;
  for (let i = from; i < to; i++) { sum += r[i]; sq += r[i] * r[i]; }
  const n = to - from;
  const mean = sum / n;
  const sd = Math.sqrt(sq / n - mean * mean);
  return sd > 1e-9 ? (mean / sd) * Math.sqrt(YEAR) : 0;
}

/** The agent. Tuning on day t reads returns up to day t and nothing later. */
export function tune(data) {
  const n = data.dates.length;
  const warm = 252;
  const signals = VARIANTS.map((v) => (t) => (t % v.every === 0 ? signal(data.adjClose, t, v) : undefined));
  const runs = VARIANTS.map((_, i) => simulate(data, signals[i], warm));
  const rets = runs.map((r) => returnsOf(r.value));
  const first = warm + LOOKBACK;
  const target = Array(n).fill(undefined);
  const log = [];
  let current = -1;
  for (let t = first; t < n; t++) {
    let changed = false;
    if ((t - first) % RETUNE === 0) {
      const raw = rets.map((r) => sharpe(r, t - LOOKBACK + 1, t + 1));
      const score = NEIGHBOURS.map((js) => js.reduce((a, j) => a + raw[j], 0) / js.length);
      const best = score.indexOf(Math.max(...score));
      if (current < 0 || score[best] > score[current] + HURDLE) { changed = best !== current; current = best; }
      const end = Math.min(n, t + 1 + RETUNE);
      log.push({ date: data.dates[t], variant: VARIANTS[current], changed, promised: raw[current], delivered: end - t > 21 ? sharpe(rets[current], t + 1, end) : null });
    }
    target[t] = changed ? signal(data.adjClose, t, VARIANTS[current]) : signals[current](t);
  }
  return { first, target, log, runs, rets };
}

export function stats(value, from, to = value.length) {
  const r = [];
  let peak = value[from];
  let dip = 0;
  for (let i = from + 1; i < to; i++) {
    r.push(value[i] / value[i - 1] - 1);
    peak = Math.max(peak, value[i]);
    dip = Math.min(dip, value[i] / peak - 1);
  }
  const total = value[to - 1] / value[from] - 1;
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const vol = Math.sqrt((r.reduce((a, b) => a + (b - mean) ** 2, 0) / r.length) * YEAR);
  return { total, yearly: (1 + total) ** (YEAR / r.length) - 1, vol, sharpe: (mean * YEAR) / vol, dip };
}

/** 95% interval for the yearly return gap, resampling 21-day blocks so streaks survive. */
export function bootstrapGap(a, b, from, { block = 21, draws = 4000, seed = 7 } = {}) {
  const gap = [];
  for (let i = from + 1; i < a.length; i++) gap.push(a[i] - b[i]);
  let x = seed;
  const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 2 ** 32; };
  const out = Array.from({ length: draws }, () => {
    let sum = 0;
    let n = 0;
    while (n < gap.length) {
      const s = Math.floor(rand() * gap.length);
      for (let j = 0; j < block && n < gap.length; j++, n++) sum += gap[(s + j) % gap.length];
    }
    return (sum / n) * YEAR;
  }).sort((p, q) => p - q);
  return { mean: (gap.reduce((p, q) => p + q, 0) / gap.length) * YEAR, low: out[Math.floor(draws * 0.025)], high: out[Math.floor(draws * 0.975)] };
}
