import { drawChart } from './chart.js';
import { local, pct, renderHoldings, renderOrders, renderResult, signedPct, table, tone, usd } from './view.js';

const $ = (id) => document.getElementById(id);
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const EVERY = { 1: 'every day', 5: 'about once a week', 21: 'about once a month' };
let S = null;
let growth = null;

function show({ state, savedAt }) {
  S = state;
  $('desk').hidden = false;
  $('stamp').textContent = `Prices through ${S.through}, updated ${local.format(new Date(savedAt))}`;
  renderResult(S);
  renderHoldings(S);
  renderOrders(S);
  const v = S.agent.variant;
  $('settings').textContent = `Current settings: up to ${v.hold} ETFs with the best ${v.window}-day return, each above its ${v.trend}-day average. It checks ${EVERY[v.every]}. Last tuned ${S.agent.tuned}.`;
  if (growth) drawChart($('growth'), growth);
}

function showBacktest(r) {
  const at = (d) => Date.parse(`${d}T12:00:00Z`);
  const first = +r.from.slice(0, 4) + 1;
  const last = +r.to.slice(0, 4);
  const spans = [];
  for (let y = first; y <= last; y += 4) spans.push({ name: String(y), open: at(y === first ? r.from : `${y - 1}-12-31`), close: at(`${y + 3}-12-31`) });
  growth = {
    base: 1000, log: true, names: ['Agent', 'SPY'], sessions: spans, stamp: (t) => month.format(t),
    curve: r.points.map((p) => ({ t: at(p.d), value: p.agent * 1000, spy: p.spy * 1000 })),
  };
  const { agent, spy } = r.full;
  $('bt-text').textContent = `From ${month.format(at(r.from))} to ${month.format(at(r.to))}, $1,000 became ${usd(1000 * (1 + agent.total))} with the agent and ${usd(1000 * (1 + spy.total))} in SPY. The agent fell less at its worst, ${pct(-agent.dip)} against ${pct(-spy.dip)}. Over the last 12 months it returned ${signedPct(r.year.agent.total)}, and SPY ${signedPct(r.year.spy.total)}.`;
  const NAMES = { agent: 'Agent', spy: 'SPY', equal: 'Equal mix', untuned: 'Untuned rule', hindsight: 'Hindsight best' };
  $('compare').replaceChildren(table(
    [[''], ['Per year'], ['Worst'], ['Sharpe', 'wide'], ['12 months']],
    Object.entries(NAMES).map(([k, name]) => [[name], [signedPct(r.full[k].yearly)], [pct(-r.full[k].dip)], [r.full[k].sharpe.toFixed(2), 'wide'], [signedPct(r.year[k].total)]]),
  ));
  $('years').replaceChildren(table(
    [['Year'], ['Agent'], ['SPY'], ['Difference']],
    r.years.toReversed().map((y) => [[y.year], [signedPct(y.agent)], [signedPct(y.spy)], [signedPct(y.agent - y.spy), tone((y.agent - y.spy) * 100)]]),
  ));
  if (S) drawChart($('growth'), growth);
}

const widths = {};
const redraw = new ResizeObserver((entries) => {
  for (const { target, contentRect: { width } } of entries) {
    const data = target.id === 'growth' ? growth : S?.curve?.length && S;
    if (data && width && Math.abs(width - (widths[target.id] ?? 0)) > 1) { widths[target.id] = width; drawChart(target, data); }
  }
});
redraw.observe($('chart'));
redraw.observe($('growth'));

fetch('report.json').then((r) => r.json()).then(showBacktest).catch(() => { $('bt-text').textContent = 'The backtest could not be loaded. Reload to try again.'; });

const failed = () => { if (!S) $('stamp').textContent = 'The saved results could not be loaded. Reload to try again.'; };
const slow = setTimeout(failed, 10_000);
const db = await globalThis.claude?.use('db');
if (!db) { clearTimeout(slow); failed(); } else {
  db.doc('state/current').onSnapshot((snap) => {
    if (!snap.exists) return;
    clearTimeout(slow);
    show(structuredClone(snap.data()));
  }, () => { clearTimeout(slow); failed(); });
}
