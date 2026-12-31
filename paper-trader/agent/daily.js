// Forward paper run: `node agent/daily.js [state.json]`. Safe to run twice, and catches up missed days.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { maxDrawdown } from '../lib/ledger.js';
import { etToMs } from '../lib/time.js';
import { load } from './data.js';
import { rebalance, tune } from './engine.js';

const BASE = 1000;
const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24']);

export function nextSessions(after, count) {
  const out = [];
  for (let t = Date.parse(`${after}T12:00:00Z`) + 86_400_000; out.length < count; t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (![0, 6].includes(new Date(t).getUTCDay()) && !HOLIDAYS.has(d)) out.push(d);
  }
  return out;
}

const lastTarget = (target, t) => { while (t >= 0 && !target[t]) t--; return target[t]; };

export function begin(data, plan, length = 5) {
  const t = data.dates.length - 1;
  return {
    began: data.dates[t], sessions: nextSessions(data.dates[t], length), last: data.dates[t],
    book: { cash: BASE, qty: {} }, spy: { cash: BASE, qty: {} },
    pending: { decided: data.dates[t], weights: lastTarget(plan.target, t) }, fills: [], days: [],
  };
}

export function advance(j, data, plan) {
  for (let t = data.dates.indexOf(j.last) + 1; t > 0 && t < data.dates.length; t++) {
    const date = data.dates[t];
    if (j.days.length >= j.sessions.length) break;
    if (date !== j.sessions[j.days.length]) throw new Error(`Expected prices for ${j.sessions[j.days.length]} but got ${date}`);
    const at = (k) => Object.fromEntries(Object.keys(data[k]).map((s) => [s, data[k][s][t]]));
    for (const book of [j.book, j.spy]) {
      for (const s of Object.keys(book.qty)) {
        if (data.splits[s]?.[date]) throw new Error(`${s} split on ${date}. Adjust the journal by hand.`);
        book.cash += book.qty[s] * (data.dividends[s]?.[date]?.amount ?? 0);
      }
    }
    if (j.pending) {
      const fills = rebalance(j.book, j.pending.weights, at('open'));
      j.fills.push(...fills.map((f) => ({ ...f, date, decided: j.pending.decided })));
      j.pending = null;
    }
    if (!j.days.length) rebalance(j.spy, { SPY: 1 }, at('open'));
    const close = at('close');
    const worth = (b) => Object.entries(b.qty).reduce((v, [s, q]) => v + q * close[s], b.cash);
    j.days.push({ date, value: worth(j.book), spy: worth(j.spy) });
    j.last = date;
    if (plan.target[t] && j.days.length < j.sessions.length) j.pending = { decided: date, weights: plan.target[t] };
  }
  return j;
}

/** The shape the monitor page draws. */
export function view(j, data, plan) {
  const price = Object.fromEntries(Object.keys(data.close).map((s) => [s, data.close[s][data.dates.indexOf(j.last)]]));
  const sessions = j.sessions.map((date) => ({ date, open: etToMs(date, '09:30'), close: etToMs(date, '16:00') }));
  const curve = j.days.map((d) => ({ t: etToMs(d.date, '16:00'), value: d.value, spy: d.spy }));
  if (curve.length) curve.unshift({ t: sessions[0].open, value: BASE, spy: BASE });
  const value = curve.at(-1)?.value ?? BASE;
  const cost = {};
  for (const f of j.fills) {
    const c = (cost[f.symbol] ??= { qty: 0, paid: 0 });
    if (f.side === 'buy') { c.qty += f.qty; c.paid += f.qty * f.price; } else { c.paid *= 1 - f.qty / c.qty; c.qty -= f.qty; }
    if (c.qty < 1e-9) delete cost[f.symbol];
  }
  const planned = !j.pending ? [] : rebalance(structuredClone(j.book), j.pending.weights, price);
  const order = (f, i, open) => ({
    id: `${f.decided}-${i}`, symbol: f.symbol, side: f.side, type: 'market', open, status: open ? 'accepted' : 'filled',
    submitted: new Date(etToMs(f.decided, '16:00')).toISOString(), notional: open ? (f.qty * f.price).toFixed(2) : null, qty: f.qty,
    limit: null, filledQty: open ? 0 : f.qty, filledPrice: open ? 0 : f.price,
  });
  const tuned = plan.log.at(-1);
  return {
    base: BASE, market: { open: false, nextOpen: sessions[j.days.length]?.open }, sessions, curve,
    week: { start: sessions[0].open, end: sessions.at(-1).close, over: j.days.length >= j.sessions.length },
    summary: { value, spy: curve.at(-1)?.spy ?? null, drawdown: maxDrawdown(curve), cash: j.book.cash, freeCash: j.book.cash },
    holdings: Object.entries(j.book.qty).map(([symbol, qty]) => ({
      symbol, qty, avg: cost[symbol].paid / cost[symbol].qty, price: price[symbol], value: qty * price[symbol], pl: qty * price[symbol] - cost[symbol].paid, free: qty,
    })).sort((a, b) => b.value - a.value),
    orders: [
      ...planned.map((f, i) => order({ ...f, decided: j.pending.decided }, `p${i}`, true)),
      ...j.fills.map((f, i) => order(f, i, false)).reverse(),
    ],
    agent: { variant: tuned.variant, tuned: tuned.date }, through: j.last,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const path = fileURLToPath(new URL('./journal.json', import.meta.url));
  let j = null;
  try { j = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const data = await load();
  const plan = tune(data);
  j = j ? advance(j, data, plan) : begin(data, plan);
  writeFileSync(path, `${JSON.stringify(j, null, 1)}\n`);
  const state = view(j, data, plan);
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ state, savedAt: new Date().toISOString() }));
  const { summary, holdings, orders, agent, through } = state;
  console.log(JSON.stringify({ through, summary, holdings, orders, agent, sessions: j.sessions, days: j.days }, null, 1));
}
