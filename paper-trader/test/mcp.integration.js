// Runs the REAL alpaca-mcp-server over stdio against a fake Alpaca REST API.
// Needs uvx. Proves tool names, argument shapes and response envelopes match.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { connectAlpaca } from '../lib/mcp.js';
import { createDesk } from '../lib/desk.js';
import { memoryStore } from '../lib/demo.js';
import { createFakeAlpaca } from '../lib/fake-alpaca.js';

test('desk works through the real MCP server', async (t) => {
  const now = () => Date.parse('2026-12-30T16:00:00Z');
  const fake = createFakeAlpaca({ now });
  const api = createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const url = new URL(req.url, 'http://x');
    try {
      const out = fake.rest(req.method, url.pathname, req.method === 'POST' ? JSON.parse(raw) : Object.fromEntries(url.searchParams));
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(422, { 'content-type': 'application/json' }).end(JSON.stringify({ message: e.message }));
    }
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${api.address().port}`;
  Object.assign(process.env, { ALPACA_API_KEY: 'test', ALPACA_SECRET_KEY: 'test', DATA_API_URL: base, NO_PROXY: '127.0.0.1' });
  const boot = `import alpaca_mcp_server.server as s; s.TRADING_API_BASE_URLS["paper"]="${base}"; s.build_server().run(transport="stdio")`;
  const broker = connectAlpaca({ command: 'uvx', args: ['--from', 'alpaca-mcp-server==2.4.1', 'python', '-c', boot] });
  t.after(async () => { await broker.close(); api.close(); });

  const desk = createDesk({ broker, store: memoryStore(), now });
  await desk.start();
  const plan = await desk.plan();
  assert.equal(plan.orders.length, 3);
  await desk.order({ ...plan.orders[0], requestId: 'integration-1' });
  const limit = await desk.order({ side: 'buy', symbol: 'SPY', type: 'limit', qty: 0.5, limitPrice: 100, requestId: 'integration-2' });
  await desk.cancel(limit.id);
  const s = await desk.state();
  assert.equal(s.holdings.length, 1);
  assert.equal(s.orders.length, 2);
  assert.equal(s.orders.find((o) => o.id === limit.id).status, 'canceled');
  assert.equal(s.sessions.length, 5);
  assert.equal(s.market.open, true);
  await assert.rejects(broker.call('cancel_order_by_id', { order_id: '00000000-0000-4000-8000-000000000099' }), /order not found/);
});
