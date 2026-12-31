// Display code shared by the local desk and the published monitor.
import { drawChart } from './chart.js';

const $ = (id) => document.getElementById(id);
export const usd = (v) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const signed = (v, f = usd) => (Math.abs(v) < 0.005 ? f(0) : `${v > 0 ? '+' : '−'}${f(Math.abs(v))}`);
export const pct = (v) => `${(v * 100).toFixed(2)}%`;
export const signedPct = (v) => (Math.abs(v) < 0.00005 ? '0.00%' : `${v > 0 ? '+' : '−'}${pct(Math.abs(v))}`);
export const tone = (v) => (Math.abs(v) < 0.005 ? '' : v > 0 ? 'up' : 'down');
export const shares = (q) => q.toLocaleString('en-US', { maximumFractionDigits: 4 });
export const local = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const STATUS = { filled: 'Filled', canceled: 'Cancelled', expired: 'Expired', rejected: 'Rejected', partially_filled: 'Partly filled' };

export function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

export function renderResult(S) {
  const { summary: s, base, week, curve, sessions } = S;
  $('value-label').textContent = week.over ? 'Your $1,000 ended the week at' : 'Your $1,000 is now';
  $('value').textContent = usd(s.value);
  const fact = (name, value, cls = '') => el('div', {}, el('dt', { textContent: name }), el('dd', { textContent: value, className: cls }));
  const pl = s.value - base;
  $('facts').replaceChildren(
    fact('Return', signedPct(pl / base), tone(pl)),
    fact('Against SPY', s.spy == null ? 'Not yet' : signed(s.value - s.spy), s.spy == null ? '' : tone(s.value - s.spy)),
    fact('Worst dip', pct(Math.abs(s.drawdown))),
    fact('Free cash', usd(s.freeCash)),
  );
  if (curve.length) drawChart($('chart'), S);
  else {
    $('chart').replaceChildren(el('p', { className: 'empty-chart', textContent: `The line starts when the market opens, ${local.format(sessions[0]?.open ?? new Date(S.market.nextOpen))}.` }));
  }

  let prev = { value: base, spy: base };
  $('days').style.gridTemplateColumns = `repeat(${sessions.length}, 1fr)`;
  $('days').replaceChildren(...sessions.map((d) => {
    const end = curve.filter((p) => p.t >= d.open && p.t <= d.close).at(-1);
    const cell = el('div', { className: `day${end ? '' : ' next'}` }, el('strong', { textContent: dayName.format(new Date(`${d.date}T12:00:00Z`)) }));
    if (end) {
      const you = end.value - prev.value;
      cell.append(el('span', { className: tone(you), textContent: signed(you) }));
      if (end.spy != null) cell.append(el('div', { className: 'muted', textContent: `SPY ${signed(end.spy - prev.spy)}` }));
      prev = { value: end.value, spy: end.spy ?? prev.spy };
    }
    return cell;
  }));
}

export function table(heads, rows) {
  const cells = (tag, list) => list.map(([v, cls = '']) => {
    const c = el(tag, { className: cls }, v);
    if (tag === 'th') c.scope = 'col';
    return c;
  });
  return el('div', { className: 'scroll' }, el('table', {},
    el('thead', {}, el('tr', {}, ...cells('th', heads))),
    el('tbody', {}, ...rows.map((r) => el('tr', {}, ...cells('td', r))))));
}

/** Leave out onSell or onCancel for a read-only page. */
export function renderHoldings(S, onSell) {
  $('holdings').replaceChildren(S.holdings.length ? table(
    [['Ticker'], ['Shares'], ['Paid', 'wide'], ['Price', 'wide'], ['Value'], ['Gain'], ['']],
    S.holdings.map((h) => {
      const sell = onSell ? el('button', { className: 'quiet', textContent: 'Sell', ariaLabel: `Sell ${h.symbol}`, disabled: h.free <= 0 }) : '';
      if (onSell) sell.onclick = () => onSell(h);
      return [[h.symbol], [shares(h.qty)], [usd(h.avg), 'wide'], [usd(h.price), 'wide'], [usd(h.value)], [signed(h.pl), tone(h.pl)], [sell]];
    }),
  ) : el('p', { className: 'muted', textContent: 'Nothing held yet.' }));
}

export function renderOrders(S, onCancel) {
  $('orders').replaceChildren(S.orders.length ? table(
    [['Order'], ['Sent', 'wide'], ['Fill'], ['Status'], ['']],
    S.orders.map((o) => {
      const size = o.notional ? usd(Number(o.notional)) : shares(Number(o.qty));
      const cancel = onCancel && o.open ? el('button', { className: 'quiet', textContent: 'Cancel', ariaLabel: `Cancel ${o.side} ${o.symbol}` }) : '';
      if (cancel) cancel.onclick = () => onCancel(o, cancel);
      return [
        [`${o.side === 'buy' ? 'Buy' : 'Sell'} ${size} ${o.symbol}${o.limit ? ` at ${usd(Number(o.limit))}` : ''}`],
        [local.format(new Date(o.submitted)), 'wide'],
        [o.filledQty ? `${shares(o.filledQty)} at ${usd(o.filledPrice)}` : 'None'],
        [STATUS[o.status] ?? (S.market.open ? 'Working' : 'Waiting for open')],
        [cancel],
      ];
    }),
  ) : el('p', { className: 'muted', textContent: 'No orders this week.' }));
}
