import { etDate, etToMs } from './time.js';

// An in-memory Alpaca with invented prices, for the demo and the tests.
// `call` mirrors MCP tool names; `rest` serves the same data at Alpaca's REST paths
// so the real MCP server can be pointed at it.
const DAY = 86_400_000;
const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-01-18']);
const SEED = { SPY: [600, 0.10], QQQ: [520, 0.16], IWM: [230, 0.03], EFA: [84, 0.06], EEM: [46, 0.12], TLT: [88, -0.05], GLD: [310, 0.22], XLE: [92, -0.08] };

export function createFakeAlpaca({ now = Date.now, accountNumber = 'PA3FAKE00001', origin = now() } = {}) {
  const orders = [];
  let n = 0;

  const price = (sym, t) => {
    const [base, drift] = SEED[sym] ?? [50 + (sym.charCodeAt(0) % 20) * 6, 0.05];
    const k = [...sym].reduce((a, c) => a + c.charCodeAt(0), 0);
    const d = (t - origin) / DAY;
    const wave = 0.009 * Math.sin(d * 1.7 + k) + 0.004 * Math.sin(d * 7.3 + k * 2) + 0.0015 * Math.sin(d * 41 + k * 3);
    return +(base * (1 + (drift * d) / 90 + wave)).toFixed(2);
  };
  const session = (date) => {
    const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
    return dow === 0 || dow === 6 || HOLIDAYS.has(date) ? null : { date, open: '09:30', close: '16:00' };
  };
  const sessions = (from, to) => {
    const out = [];
    for (let t = Date.parse(`${from}T12:00:00Z`); t <= Date.parse(`${to}T12:00:00Z`); t += DAY) {
      const s = session(new Date(t).toISOString().slice(0, 10));
      if (s) out.push(s);
    }
    return out;
  };
  const ms = (s) => ({ open: etToMs(s.date, s.open), close: etToMs(s.date, s.close) });
  const near = (t) => sessions(etDate(t - 7 * DAY), etDate(t + 7 * DAY)).map(ms);
  const isOpenAt = (t) => near(t).some((s) => t >= s.open && t < s.close);
  const iso = (t) => new Date(t).toISOString();
  const fail = (message) => { throw new Error(message); };

  function settle(o, t) {
    if (['filled', 'canceled'].includes(o.status) || !isOpenAt(t)) return;
    const p = price(o.symbol, t);
    if (o.limit_price && (o.side === 'buy' ? p > +o.limit_price : p < +o.limit_price)) return;
    Object.assign(o, {
      status: 'filled', filled_at: iso(t), filled_avg_price: String(p),
      filled_qty: o.notional ? String(Math.floor((o.notional / p) * 1e6) / 1e6) : o.qty,
    });
  }

  const tools = {
    get_account_info: () => ({ account_number: accountNumber, status: 'ACTIVE', cash: '100000', equity: '100000' }),
    get_clock: () => {
      const t = now();
      const all = near(t);
      return {
        timestamp: iso(t), is_open: isOpenAt(t),
        next_open: iso(all.find((s) => s.open > t).open), next_close: iso(all.find((s) => s.close > t).close),
      };
    },
    get_calendar: ({ start, end }) => sessions(start.slice(0, 10), end.slice(0, 10)),
    get_stock_bars: ({ symbols, timeframe, start }) => {
      const from = Date.parse(start);
      const bars = {};
      for (const sym of symbols.split(',')) {
        bars[sym] = sessions(etDate(from), etDate(now())).flatMap((s) => {
          const { open, close } = ms(s);
          const step = timeframe === '1Day' ? close - open : 15 * 60_000;
          const list = [];
          for (let t = open; t < close && t < now(); t += step) {
            if (t < from) continue;
            const at = timeframe === '1Day' ? etToMs(s.date, '00:00') : t;
            list.push({ t: iso(at), o: price(sym, t), c: price(sym, Math.min(t + step, now())) });
          }
          return list;
        });
      }
      return { bars, next_page_token: null };
    },
    get_stock_snapshot: ({ symbols }) => {
      const last = near(now()).filter((s) => s.open <= now()).at(-1);
      const t = Math.min(now(), last.close);
      return Object.fromEntries(symbols.split(',').map((s) => [s, { latestTrade: { p: price(s, t), t: iso(t) } }]));
    },
    get_orders: ({ after }) => {
      orders.forEach((o) => settle(o, now()));
      return orders.filter((o) => !after || Date.parse(o.submitted_at) > Date.parse(after)).map((o) => ({ ...o }));
    },
    place_stock_order: (a) => {
      if (orders.some((o) => o.client_order_id === a.client_order_id)) fail('client_order_id must be unique');
      const o = {
        id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, client_order_id: a.client_order_id,
        symbol: a.symbol, side: a.side, type: a.type, status: 'accepted', submitted_at: iso(now()),
        qty: a.qty ?? null, notional: a.notional ?? null, limit_price: a.limit_price ?? null,
        filled_qty: '0', filled_avg_price: null, filled_at: null,
      };
      settle(o, now());
      orders.push(o);
      return { ...o };
    },
    cancel_order_by_id: ({ order_id: id }) => {
      const o = orders.find((x) => x.id === id) ?? fail('order not found');
      if (o.status === 'filled') fail('order is already filled');
      o.status = 'canceled';
      return {};
    },
  };

  /** Drop finished orders into the past so the demo opens mid-week. */
  function backfill(list) {
    for (const { at, ...o } of list) {
      const p = price(o.symbol, at);
      orders.push({
        id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, type: 'market', qty: null, limit_price: null,
        status: 'filled', submitted_at: iso(at), filled_at: iso(at), filled_avg_price: String(p),
        filled_qty: o.qty ?? String(Math.floor((o.notional / p) * 1e6) / 1e6), ...o,
      });
    }
  }

  const ROUTES = {
    'GET /v2/account': 'get_account_info', 'GET /v2/clock': 'get_clock', 'GET /v2/calendar': 'get_calendar',
    'GET /v2/orders': 'get_orders', 'POST /v2/orders': 'place_stock_order',
    'GET /v2/stocks/bars': 'get_stock_bars', 'GET /v2/stocks/snapshots': 'get_stock_snapshot',
  };
  function rest(method, path, params) {
    const del = method === 'DELETE' && path.match(/^\/v2\/orders\/(.+)$/);
    if (del) return tools.cancel_order_by_id({ order_id: del[1] });
    return tools[ROUTES[`${method} ${path}`] ?? fail(`no route ${method} ${path}`)](params);
  }

  return {
    call: async (name, args = {}) => (tools[name] ?? fail(`unknown tool ${name}`))(args),
    close: async () => {}, rest, backfill, price, sessions, sessionMs: ms,
  };
}
