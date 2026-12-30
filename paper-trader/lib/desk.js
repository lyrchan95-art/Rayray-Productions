import { randomUUID } from 'node:crypto';
import { checkOrder, equityCurve, fillsFrom, isOpen, maxDrawdown, replay, reservations } from './ledger.js';
import { propose, rank, RULE, UNIVERSE } from './strategy.js';
import { etDate, etToMs } from './time.js';

const DAY = 86_400_000;
const BAR = 15 * 60_000;
export const BASE = 1000;
const FEED = 'iex'; // the free feed

/**
 * The desk joins the ledger to a broker. `broker.call(tool, args)` is Alpaca's MCP
 * server in real use and an in-memory stand-in for the demo and the tests.
 */
export function createDesk({ broker, store, now = Date.now }) {
  const cache = new Map();
  const placed = new Map(); // orders just sent, in case the order list lags behind
  let queue = Promise.resolve();

  const cached = async (key, ttl, load) => {
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttl) return hit.value;
    const value = await load();
    cache.set(key, { at: now(), value });
    return value;
  };

  async function fetchOrders(week) {
    const found = new Map();
    let after = new Date(week.start - 60_000).toISOString();
    for (;;) {
      const page = await broker.call('get_orders', { status: 'all', limit: 500, after, direction: 'asc' });
      for (const o of page) found.set(o.id, o);
      if (page.length < 500) break;
      after = page.at(-1).submitted_at;
    }
    for (const [id, o] of placed) {
      if (found.has(id)) placed.delete(id);
      else found.set(id, o);
    }
    return [...found.values()].filter((o) => o.client_order_id?.startsWith(`${week.id}-`));
  }

  async function assertPaper() {
    const account = await cached('account', 30_000, () => broker.call('get_account_info'));
    if (!String(account.account_number).startsWith('PA')) {
      throw new Error('This is not a paper account. Orders are blocked.');
    }
    return account;
  }

  const getSessions = (week) => cached(`sessions:${week.id}`, DAY, async () => {
    const days = await broker.call('get_calendar', {
      start: `${etDate(week.start)}T00:00:00Z`, end: `${etDate(week.end)}T00:00:00Z`,
    });
    return days
      .map((d) => ({ date: d.date, open: etToMs(d.date, d.open), close: etToMs(d.date, d.close) }))
      .filter((s) => s.close > week.start && s.open < week.end);
  });

  async function getBars(symbols, timeframe, since, extra = {}) {
    const res = await broker.call('get_stock_bars', {
      symbols: symbols.join(','), timeframe, start: new Date(since).toISOString(), limit: 10_000, feed: FEED, ...extra,
    });
    return { bars: res.bars ?? {}, truncated: Boolean(res.next_page_token) };
  }

  async function getPrices(symbols) {
    const res = await broker.call('get_stock_snapshot', { symbols: symbols.join(','), feed: FEED });
    const snaps = res.snapshots ?? res;
    return Object.fromEntries(symbols.map((s) => [s, snaps[s]?.latestTrade?.p]).filter(([, p]) => p));
  }

  async function state() {
    const [clock, account] = await Promise.all([broker.call('get_clock'), assertPaper()]);
    const week = store.get();
    const market = { open: clock.is_open, nextOpen: clock.next_open, nextClose: clock.next_close };
    if (!week) return { market, account: { number: account.account_number }, week: null, base: BASE };

    const [orders, sessions] = await Promise.all([fetchOrders(week), getSessions(week)]);
    const symbols = [...new Set(['SPY', ...orders.map((o) => o.symbol)])].sort();
    const [prices, intraday] = await Promise.all([
      getPrices(symbols),
      cached(`bars:${symbols}`, 60_000, () => getBars(symbols, '15Min', week.start - BAR)),
    ]);
    const bars = Object.fromEntries(Object.entries(intraday.bars)
      .map(([s, list]) => [s, list.map((b) => ({ t: Date.parse(b.t), o: b.o, c: b.c }))]));

    const fills = fillsFrom(orders);
    const curve = equityCurve({
      fills, bars, sessions, start: week.start, end: week.end, now: now(), base: BASE, barMs: BAR, live: prices,
    });
    const book = replay(fills, BASE);
    const held = reservations(orders);
    const last = curve.at(-1) ?? { value: BASE, spy: null };
    return {
      market,
      account: { number: account.account_number },
      base: BASE,
      week: { ...week, over: now() >= week.end },
      sessions,
      curve,
      summary: {
        value: last.value, spy: last.spy, drawdown: maxDrawdown(curve),
        cash: book.cash, freeCash: Math.max(0, book.cash - held.cash), realized: book.realized,
      },
      holdings: Object.entries(book.positions).map(([symbol, p]) => {
        const price = prices[symbol] ?? p.last;
        return {
          symbol, qty: p.qty, avg: p.cost / p.qty, price, value: p.qty * price, pl: p.qty * price - p.cost,
          free: Math.max(0, p.qty - (held.shares[symbol] ?? 0)),
        };
      }).sort((a, b) => b.value - a.value),
      orders: orders.map((o) => ({
        id: o.id, symbol: o.symbol, side: o.side, type: o.type, status: o.status, open: isOpen(o),
        submitted: o.submitted_at, notional: o.notional, qty: o.qty, limit: o.limit_price,
        filledQty: Number(o.filled_qty ?? 0), filledPrice: Number(o.filled_avg_price ?? 0),
      })).sort((a, b) => Date.parse(b.submitted) - Date.parse(a.submitted)),
      warning: intraday.truncated ? 'Too much price history for one request, so the chart is missing some points.' : null,
    };
  }

  async function plan() {
    const s = await state();
    if (!s.week) throw new Error('Start the week first.');
    const universe = Object.keys(UNIVERSE);
    const [{ bars }, prices] = await Promise.all([
      cached('daily', 10 * 60_000, () => getBars(universe, '1Day', now() - 130 * DAY, { adjustment: 'all' })),
      getPrices(universe),
    ]);
    // Rank on finished days only: today's bar still moves while the market is open.
    const today = etDate(now());
    const closes = Object.fromEntries(Object.entries(bars)
      .map(([sym, list]) => [sym, list.filter((b) => etDate(Date.parse(b.t)) < today).map((b) => b.c)]));
    const ranking = rank(closes);
    if (ranking.length < universe.length) throw new Error('Price history is incomplete, so there is no signal to act on.');
    const { picks, orders } = propose({
      ranking, prices, equity: s.summary.value, freeCash: s.summary.freeCash,
      positions: Object.fromEntries(s.holdings.map((h) => [h.symbol, h])),
    });
    return { ranking, picks, rule: RULE, blocked: s.week.over || s.orders.some((o) => o.open), orders };
  }

  // One order at a time, so two quick clicks cannot spend the same dollar.
  const serial = (fn) => {
    const run = queue.then(fn);
    queue = run.catch(() => {});
    return run;
  };

  const order = (ticket) => serial(async () => {
    const week = store.get();
    if (!week) throw new Error('Start the week first.');
    if (now() >= week.end && ticket.side === 'buy') throw new Error('The week is over. You can still sell.');
    if (!/^[a-z0-9-]{8,40}$/.test(ticket.requestId ?? '')) throw new Error('Missing request id.');
    await assertPaper();
    const orders = await fetchOrders(week);
    const clientId = `${week.id}-${ticket.requestId}`;
    const repeat = orders.find((o) => o.client_order_id === clientId);
    if (repeat) return repeat; // a retry of something that did go through
    const args = checkOrder(ticket, orders, BASE);
    const sent = await broker.call('place_stock_order', { ...args, client_order_id: clientId });
    placed.set(sent.id, sent);
    return sent;
  });

  const cancel = (id) => serial(async () => {
    const week = store.get();
    const mine = week && (await fetchOrders(week)).find((o) => o.id === id);
    if (!mine) throw new Error('That order is not part of this week.');
    placed.delete(id);
    await broker.call('cancel_order_by_id', { order_id: id });
    return { ok: true };
  });

  const start = () => serial(async () => {
    await assertPaper();
    const old = store.get();
    if (old) {
      const orders = await fetchOrders(old);
      if (orders.some(isOpen) || Object.keys(replay(fillsFrom(orders), BASE).positions).length) {
        throw new Error('Sell your holdings and cancel open orders before starting a new week.');
      }
    }
    const week = { id: `pw${randomUUID().slice(0, 6)}`, start: now(), end: now() + 7 * DAY };
    store.add(week);
    return week;
  });

  return { state, plan, order, cancel, start };
}
