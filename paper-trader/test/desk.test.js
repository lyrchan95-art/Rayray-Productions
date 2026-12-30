import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDesk } from '../lib/desk.js';
import { createDemo, memoryStore } from '../lib/demo.js';
import { createFakeAlpaca } from '../lib/fake-alpaca.js';
import { createApp } from '../server.js';

const HOUR = 3_600_000;
const setup = (iso = '2026-12-30T16:00:00Z', opts = {}) => {
  const clock = { t: Date.parse(iso) };
  const now = () => clock.t;
  const broker = createFakeAlpaca({ now, ...opts });
  return { clock, broker, desk: createDesk({ broker, store: memoryStore(), now }) };
};
let id = 0;
const buy = (symbol, dollars) => ({ side: 'buy', symbol, dollars, requestId: `request-${++id}` });

test('a full week: buy, watch, sell, stop, restart', async () => {
  const { desk, clock } = setup();
  assert.equal((await desk.state()).week, null);
  await desk.start();
  await desk.order(buy('QQQ', 400));
  clock.t += 26 * HOUR;
  let s = await desk.state();
  assert.equal(s.sessions.length, 5); // New Year's Day is closed
  assert.ok(s.curve.length > 20);
  assert.ok(Math.abs(s.summary.value - (s.summary.cash + s.holdings[0].value)) < 1e-6);
  await assert.rejects(desk.start(), /Sell your holdings/);
  clock.t += 6 * 24 * HOUR;
  s = await desk.state();
  assert.equal(s.week.over, true);
  await assert.rejects(desk.order(buy('SPY', 10)), /week is over/);
  await desk.order({ side: 'sell', symbol: 'QQQ', qty: s.holdings[0].free, requestId: 'sell-everything' });
  assert.equal((await desk.state()).summary.value, s.summary.value); // result is frozen
  await desk.start();
  assert.equal((await desk.state()).summary.cash, 1000);
});

test('two simultaneous orders cannot overspend', async () => {
  const { desk } = setup();
  await desk.start();
  const r = await Promise.allSettled([desk.order(buy('SPY', 700)), desk.order(buy('QQQ', 700))]);
  assert.deepEqual(r.map((x) => x.status), ['fulfilled', 'rejected']);
});

test('retrying a request does not place it twice', async () => {
  const { desk } = setup();
  await desk.start();
  const t = buy('SPY', 100);
  assert.equal((await desk.order(t)).id, (await desk.order(t)).id);
  assert.equal((await desk.state()).orders.length, 1);
});

test('orders sent while closed wait, and can be cancelled', async () => {
  const { desk } = setup('2027-01-01T16:00:00Z');
  await desk.start();
  const o = await desk.order(buy('SPY', 900));
  let s = await desk.state();
  assert.equal(s.summary.freeCash, 100);
  assert.deepEqual(s.curve, []);
  await desk.cancel(o.id);
  s = await desk.state();
  assert.equal(s.summary.freeCash, 1000);
});

test('orders placed outside this tool are ignored', async () => {
  const { desk, broker } = setup();
  await desk.start();
  await broker.call('place_stock_order', { symbol: 'XLE', side: 'buy', type: 'market', notional: '5000', client_order_id: 'mine' });
  const s = await desk.state();
  assert.equal(s.orders.length, 0);
  assert.equal(s.summary.cash, 1000);
});

test('a live account is refused', async () => {
  const { desk } = setup(undefined, { accountNumber: '123456789' });
  await assert.rejects(desk.start(), /not a paper account/);
});

test('plan can be followed, then has nothing left to do', async () => {
  const { desk } = setup();
  await desk.start();
  const p = await desk.plan();
  assert.equal(p.orders.length, 3);
  for (const o of p.orders) await desk.order({ ...o, requestId: `request-${++id}` });
  assert.deepEqual((await desk.plan()).orders, []);
});

test('demo opens mid-week whatever the day', async () => {
  for (let d = 0; d < 14; d++) {
    const now = () => Date.parse('2026-12-28T03:00:00Z') + d * 24 * HOUR;
    const s = await createDesk({ ...createDemo(now), now }).state();
    assert.ok(s.curve.length > 5 && s.holdings.length > 0 && !s.week.over, `day ${d}`);
  }
});

test('other websites cannot reach the API', async () => {
  const { desk } = setup();
  const app = createApp({ desk, mode: 'demo', port: 0 });
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  const { port } = app.address();
  const real = createApp({ desk, mode: 'demo', port });
  app.removeAllListeners('request');
  app.on('request', (...a) => real.emit('request', ...a));
  const hit = (method, path, headers) => new Promise((resolve) => {
    http.request({ port, host: '127.0.0.1', method, path, headers }, (r) => { r.resume(); resolve(r.statusCode); }).end();
  });
  assert.equal(await hit('GET', '/api/state', {}), 200);
  assert.equal(await hit('GET', '/api/state', { host: 'evil.test' }), 403);
  assert.equal(await hit('POST', '/api/start', { origin: 'https://evil.test', 'content-type': 'application/json' }), 403);
  assert.equal(await hit('POST', '/api/start', { 'content-type': 'text/plain' }), 415);
  assert.equal(await hit('POST', '/api/start', { 'content-type': 'application/json' }), 200);
  app.close();
});
