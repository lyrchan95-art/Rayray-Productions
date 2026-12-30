import test from 'node:test';
import assert from 'node:assert/strict';
import { checkOrder, equityCurve, fillsFrom, maxDrawdown, replay } from '../lib/ledger.js';
import { propose, rank, UNIVERSE } from '../lib/strategy.js';
import { etToMs } from '../lib/time.js';
import { unwrap } from '../lib/mcp.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const T = Date.parse('2026-12-30T15:00:00Z');
const done = (side, symbol, qty, price, min = 0) => ({
  side, symbol, status: 'filled', qty: String(qty), filled_qty: String(qty), filled_avg_price: String(price),
  filled_at: new Date(T + min * 60_000).toISOString(),
});

test('replay tracks cash, average cost and realized profit', () => {
  const r = replay(fillsFrom([done('buy', 'SPY', 1, 100), done('buy', 'SPY', 1, 200, 1), done('sell', 'SPY', 1, 180, 2)]), 1000);
  near(r.cash, 880); near(r.realized, 30); near(r.positions.SPY.qty, 1); near(r.positions.SPY.cost, 150);
});

test('partial fills on a cancelled order still count', () => {
  const r = replay(fillsFrom([{ ...done('buy', 'SPY', 0.5, 100), status: 'canceled', qty: '2' }]), 1000);
  near(r.cash, 950);
});

test('budget: open orders reserve cash and shares', () => {
  const open = { side: 'buy', symbol: 'QQQ', status: 'accepted', notional: '700', filled_qty: '0' };
  assert.throws(() => checkOrder({ side: 'buy', symbol: 'SPY', dollars: 301 }, [open], 1000), /\$300\.00 free/);
  assert.equal(checkOrder({ side: 'buy', symbol: 'spy', dollars: 300 }, [open], 1000).notional, '300.00');
  const book = [done('buy', 'SPY', 2, 100), { side: 'sell', symbol: 'SPY', status: 'new', qty: '1.5', filled_qty: '0' }];
  assert.throws(() => checkOrder({ side: 'sell', symbol: 'SPY', qty: 1 }, book, 1000), /up to 0\.5 SPY/);
  assert.throws(() => checkOrder({ side: 'sell', symbol: 'GLD', qty: 1 }, book, 1000), /Short selling is off/);
});

test('bad tickets are refused', () => {
  for (const t of [
    { side: 'buy', symbol: 'SPY', dollars: 'x' }, { side: 'buy', symbol: 'SPY', dollars: 0.5 },
    { side: 'buy', symbol: 'SPY', dollars: -5 }, { side: 'buy', symbol: '../x', dollars: 5 },
    { side: 'buy', symbol: 'SPY', type: 'limit', qty: 1 }, { side: 'buy', symbol: 'SPY', type: 'limit', qty: 11, limitPrice: 100 },
    { side: 'sell', symbol: 'SPY', qty: 0 }, { side: 'buy', symbol: 'SPY', type: 'stop', dollars: 5 },
  ]) assert.throws(() => checkOrder(t, [], 1000), JSON.stringify(t));
});

test('a held position can be sold down to exactly zero', () => {
  const book = [done('buy', 'SPY', 0.499583, 600.5)];
  const { qty } = checkOrder({ side: 'sell', symbol: 'SPY', qty: 0.499583 }, book, 1000);
  assert.equal(qty, '0.499583');
  assert.deepEqual(replay(fillsFrom([...book, done('sell', 'SPY', qty, 600, 1)]), 1000).positions, {});
});

test('equity curve marks to bars, indexes SPY, and freezes at the end', () => {
  const barMs = 60_000;
  const bar = (i, o, c) => ({ t: T + i * barMs, o, c });
  const args = {
    fills: fillsFrom([done('buy', 'QQQ', 5, 100, 0.5)]), start: T, base: 1000, barMs, sessions: [{ open: T, close: T + 10 * barMs }],
    bars: { SPY: [bar(0, 50, 51), bar(1, 51, 52), bar(2, 52, 40)], QQQ: [bar(0, 100, 102), bar(1, 102, 110), bar(2, 110, 10)] },
  };
  const c = equityCurve({ ...args, now: T + 2 * barMs, end: T + 99 * barMs });
  assert.deepEqual(c.map((p) => Math.round(p.value)), [1000, 1010, 1050]);
  assert.deepEqual(c.map((p) => Math.round(p.spy)), [1000, 1020, 1040]);
  const live = equityCurve({ ...args, now: T + 2 * barMs, end: T + 99 * barMs, live: { QQQ: 120 } });
  near(live.at(-1).value, 1100);
  const frozen = equityCurve({ ...args, now: T + 9 * barMs, end: T + 2 * barMs, live: { QQQ: 1 } });
  near(frozen.at(-1).value, 1050);
});

test('no curve before the first session opens', () => {
  assert.deepEqual(equityCurve({ fills: [], bars: {}, sessions: [{ open: T + 1e6, close: T + 2e6 }], start: T, end: T + 1e9, now: T + 5, base: 1000, barMs: 1 }), []);
});

test('drawdown is measured from the running peak', () => near(maxDrawdown([1000, 1100, 990, 1050].map((value) => ({ value }))), -0.1));

test('signal: missing data never proposes a sale, buys wait for cash', () => {
  const up = Array.from({ length: 80 }, (_, i) => 100 + i);
  const closes = Object.fromEntries(Object.keys(UNIVERSE).map((s, i) => [s, up.map((v) => v + i * 50)]));
  delete closes.TLT;
  const ranking = rank(closes);
  const prices = Object.fromEntries(Object.keys(UNIVERSE).map((s) => [s, 100]));
  const r = propose({ ranking, prices, equity: 1000, freeCash: 650, positions: { TLT: { qty: 2 }, XLE: { qty: 1 } } });
  assert.deepEqual(r.picks, ['SPY', 'QQQ', 'IWM']);
  assert.ok(!r.orders.some((o) => o.symbol === 'TLT'));
  assert.equal(r.orders.find((o) => o.symbol === 'XLE').side, 'sell');
  assert.deepEqual(r.orders.filter((o) => o.side === 'buy').map((o) => o.waiting), [false, false, true]);
});

test('New York times survive daylight saving', () => {
  assert.equal(new Date(etToMs('2026-12-30', '09:30')).toISOString(), '2026-12-30T14:30:00.000Z');
  assert.equal(new Date(etToMs('2026-07-01', '09:30')).toISOString(), '2026-07-01T13:30:00.000Z');
});

test('MCP envelopes unwrap and broker errors surface', () => {
  const wrap = (data) => ({ content: [], structuredContent: { _alpaca_mcp_security: {}, data } });
  assert.deepEqual(unwrap(wrap({ result: [1] })), [1]);
  assert.deepEqual(unwrap(wrap({ is_open: true })), { is_open: true });
  assert.throws(() => unwrap(wrap({ error: { message: 'API rejected the order', http_status: 403, detail: { message: 'insufficient buying power' } } })), /insufficient buying power \(HTTP 403\)/);
  assert.throws(() => unwrap({ isError: true, content: [{ type: 'text', text: 'nope' }] }), /nope/);
});
