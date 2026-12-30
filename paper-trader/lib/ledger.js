// Pure accounting. Nothing here talks to a network, so all of it is unit-tested.
// Alpaca's paper account holds $100k by default; this module carves out a
// $1,000 sleeve from it by replaying only the orders this tool placed.

const DONE = new Set(['filled', 'canceled', 'expired', 'rejected', 'replaced']);
const EPS = 1e-9;
const num = (v) => (v == null || v === '' ? 0 : Number(v));

export const isOpen = (o) => !DONE.has(o.status);

export function fillsFrom(orders) {
  return orders
    .filter((o) => num(o.filled_qty) > 0)
    .map((o) => ({
      t: Date.parse(o.filled_at ?? o.updated_at ?? o.submitted_at),
      symbol: o.symbol,
      side: o.side,
      qty: num(o.filled_qty),
      price: num(o.filled_avg_price),
    }))
    .sort((a, b) => a.t - b.t);
}

/** Replay fills up to `until` using average cost. */
export function replay(fills, base, until = Infinity) {
  let cash = base;
  let realized = 0;
  const positions = {};
  for (const f of fills) {
    if (f.t > until) break;
    const p = (positions[f.symbol] ??= { qty: 0, cost: 0, last: f.price });
    p.last = f.price;
    if (f.side === 'buy') {
      cash -= f.qty * f.price;
      p.qty += f.qty;
      p.cost += f.qty * f.price;
    } else {
      const avg = p.qty > EPS ? p.cost / p.qty : 0;
      cash += f.qty * f.price;
      realized += f.qty * (f.price - avg);
      p.qty -= f.qty;
      p.cost -= f.qty * avg;
    }
    if (p.qty < EPS) delete positions[f.symbol];
  }
  return { cash, realized, positions };
}

/** Cash and shares already promised to orders that have not finished. */
export function reservations(orders) {
  let cash = 0;
  const shares = {};
  for (const o of orders.filter(isOpen)) {
    const left = num(o.qty) - num(o.filled_qty);
    if (o.side === 'sell') shares[o.symbol] = (shares[o.symbol] ?? 0) + left;
    else if (o.notional != null) cash += Math.max(0, num(o.notional) - num(o.filled_qty) * num(o.filled_avg_price));
    else cash += left * num(o.limit_price);
  }
  return { cash, shares };
}

const round6 = (n) => Math.floor(n * 1e6 + 1e-6) / 1e6;

/** Turn a ticket into Alpaca order arguments, or throw a message fit for the UI. */
export function checkOrder(ticket, orders, base) {
  const symbol = String(ticket.symbol ?? '').trim().toUpperCase();
  const { side } = ticket;
  const type = ticket.type ?? 'market';
  if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(symbol)) throw new Error('Enter a US stock or ETF ticker, like SPY.');
  if (!['buy', 'sell'].includes(side) || !['market', 'limit'].includes(type)) throw new Error('Unsupported order.');
  const book = replay(fillsFrom(orders), base);
  const held = reservations(orders);
  const args = { symbol, side, type, time_in_force: 'day' };

  if (side === 'buy' && type === 'market') {
    // Dollar orders cannot overshoot the budget if the price jumps before the fill.
    const dollars = Math.floor(Number(ticket.dollars) * 100 + 1e-6) / 100;
    if (!(dollars >= 1)) throw new Error('The smallest buy is $1.');
    assertCash(dollars, book.cash - held.cash);
    return { ...args, notional: dollars.toFixed(2) };
  }

  const qty = round6(Number(ticket.qty));
  if (!(qty > 0)) throw new Error('Enter how many shares.');
  args.qty = String(qty);
  if (type === 'limit') {
    const limit = Number(ticket.limitPrice);
    if (!(limit > 0)) throw new Error('Enter a limit price.');
    args.limit_price = limit.toFixed(limit < 1 ? 4 : 2);
  }
  if (side === 'buy') {
    assertCash(qty * Number(args.limit_price), book.cash - held.cash);
  } else {
    const free = (book.positions[symbol]?.qty ?? 0) - (held.shares[symbol] ?? 0);
    if (qty > free + 1e-6) {
      throw new Error(`You can sell up to ${round6(Math.max(0, free))} ${symbol}. Short selling is off.`);
    }
  }
  return args;
}

function assertCash(cost, free) {
  if (cost > free + 0.005) {
    throw new Error(`That costs $${cost.toFixed(2)} and you have $${Math.max(0, free).toFixed(2)} free.`);
  }
}

/**
 * Rebuild the equity curve from fills and price bars. Because the inputs all live
 * at Alpaca, the tool can be closed all week without leaving a hole in the chart.
 * bars: { SYM: [{ t: startMs, o, c }] }, sessions: [{ open, close }] in ms.
 */
export function equityCurve({ fills, bars, sessions, start, end, now, base, barMs, live = {} }) {
  const until = Math.min(now, end);
  const inSession = (t) => sessions.some((s) => t >= s.open && t < s.close);
  const clean = {};
  for (const [sym, list] of Object.entries(bars)) {
    clean[sym] = list.filter((b) => inSession(b.t)).sort((a, b) => a.t - b.t);
  }
  const first = sessions.find((s) => s.close > start);
  if (!first || until < first.open) return [];

  const spy = clean.SPY ?? [];
  const spyBase = spy.find((b) => b.t >= start - barMs)?.o;
  const t0 = Math.max(start, first.open);
  const times = new Set([t0]);
  for (const list of Object.values(clean)) {
    for (const b of list) if (b.t + barMs > t0 && b.t + barMs <= until) times.add(b.t + barMs);
  }
  // "Now", pulled back to the last close when the market is shut.
  const lastSession = sessions.filter((s) => s.open <= until).at(-1);
  const tNow = Math.max(t0, Math.min(until, lastSession.close));
  times.add(tNow);

  const cursor = {};
  const priceAt = (sym, t) => {
    const list = clean[sym] ?? [];
    let i = cursor[sym] ?? -1;
    while (i + 1 < list.length && list[i + 1].t + barMs <= t) i++;
    cursor[sym] = i;
    return list[i];
  };
  const isLive = now <= end;
  return [...times].sort((a, b) => a - b).map((t) => {
    const at = isLive && t === tNow;
    // At the live edge count every fill, including one stamped after the close.
    const { cash, positions } = replay(fills, base, at ? now : t);
    let value = cash;
    for (const [sym, p] of Object.entries(positions)) {
      value += p.qty * ((at && live[sym]) || priceAt(sym, t)?.c || p.last);
    }
    const s = (at && live.SPY) || priceAt('SPY', t)?.c;
    return { t, value, spy: spyBase ? (t === t0 || !s ? base : (base * s) / spyBase) : null };
  });
}

export function maxDrawdown(curve) {
  let peak = -Infinity;
  let worst = 0;
  for (const { value } of curve) {
    peak = Math.max(peak, value);
    worst = Math.min(worst, value / peak - 1);
  }
  return worst;
}
