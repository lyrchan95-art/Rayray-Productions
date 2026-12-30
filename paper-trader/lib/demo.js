import { createFakeAlpaca } from './fake-alpaca.js';
import { etDate } from './time.js';

/** A week already under way, with invented prices and fills. Nothing is saved. */
export function createDemo(now = Date.now) {
  const broker = createFakeAlpaca({ now, accountNumber: 'PA-DEMO' });
  const DAY = 86_400_000;
  const HOUR = 3_600_000;
  const past = broker.sessions(etDate(now() - 5.5 * DAY), etDate(now())).map(broker.sessionMs).filter((s) => s.close < now());
  const [a, b] = past;
  const week = { id: 'demo', start: a.open + HOUR / 2, end: a.open + HOUR / 2 + 7 * DAY };
  const t = week.start + 5 * 60_000;
  broker.backfill([
    { at: t, client_order_id: 'demo-1', symbol: 'QQQ', side: 'buy', notional: '300.00' },
    { at: t + 60_000, client_order_id: 'demo-2', symbol: 'GLD', side: 'buy', notional: '300.00' },
    { at: t + 2 * HOUR, client_order_id: 'demo-3', symbol: 'IWM', side: 'buy', notional: '200.00' },
    ...(b ? [{ at: b.open + 3 * HOUR, client_order_id: 'demo-4', symbol: 'IWM', side: 'sell', qty: '0.4' }] : []),
  ]);
  return { broker, store: memoryStore([week]) };
}

export function memoryStore(weeks = []) {
  return { get: () => weeks.at(-1) ?? null, add: (w) => weeks.push(w) };
}
