import { drawChart } from './chart.js';
import { el, local, renderHoldings, renderOrders, renderResult, shares, usd } from './view.js';

const $ = (id) => document.getElementById(id);
let S = null;

async function api(path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, body && {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch { throw new Error('The local server is not running. Start it with npm start.'); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function alertUser(text) {
  $('alert').hidden = !text;
  if ($('alert').textContent !== (text ?? '')) $('alert').textContent = text ?? '';
}

let timer;
async function refresh() {
  clearTimeout(timer);
  try {
    S = await api('state');
    render();
    alertUser(S.warning);
  } catch (e) {
    alertUser(S?.week ? `${e.message} Showing the last figures received.` : e.message);
  }
  timer = setTimeout(() => { if (!document.hidden) refresh(); }, 30_000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

function render() {
  const { mode, week, market } = S;
  $('setup').hidden = mode !== 'setup';
  $('begin').hidden = mode === 'setup' || Boolean(week);
  $('desk').hidden = !week;
  $('mode').hidden = mode !== 'demo';
  $('mode').textContent = 'Demo: invented prices';
  if (market) {
    $('market').textContent = market.open
      ? `Market open until ${local.format(new Date(market.nextClose))}`
      : `Market closed, opens ${local.format(new Date(market.nextOpen))}`;
  }
  if (!week) return;
  renderResult(S);
  renderHoldings(S, onSell);
  renderOrders(S, onCancel);
  $('tickers').replaceChildren(...S.holdings.map((h) => el('option', { value: h.symbol })));
  syncTicket();
}

const onSell = (h) => fillTicket({ side: 'sell', type: 'market', symbol: h.symbol, qty: h.free });
async function onCancel(o, button) {
  button.disabled = true;
  try { await api('cancel', { id: o.id }); await refresh(); } catch (e) { button.disabled = false; alertUser(e.message); }
}

// ---- Ticket
const form = $('ticket');
let requestId = crypto.randomUUID();
const byDollars = () => form.side.value === 'buy' && form.type.value === 'market';

function syncTicket() {
  const side = form.side.value;
  const symbol = form.symbol.value.trim().toUpperCase();
  const show = { dollars: byDollars(), qty: !byDollars(), limitPrice: form.type.value === 'limit' };
  for (const [name, on] of Object.entries(show)) form.querySelector(`[data-for=${name}]`).hidden = !on;
  $('submit').textContent = `${side === 'buy' ? 'Buy' : 'Sell'}${symbol ? ` ${symbol}` : ''}`;
  const held = S.holdings.find((h) => h.symbol === symbol);
  let hint = side === 'buy' ? `${usd(S.summary.freeCash)} free.` : symbol ? `You can sell ${held ? shares(held.free) : 0} ${symbol}.` : 'Choose something you hold.';
  if (!S.market.open) hint += ' The market is closed, so the order waits for the next open.';
  if (S.week.over && side === 'buy') hint = 'The week is over. You can still sell.';
  $('hint').textContent = hint;
  $('submit').disabled = S.week.over && side === 'buy';
}
function fillTicket(t) {
  for (const [k, v] of Object.entries(t)) form[k].value = v;
  requestId = crypto.randomUUID();
  $('ticket-msg').textContent = '';
  syncTicket();
  $('submit').focus();
}
form.addEventListener('input', () => { requestId = crypto.randomUUID(); $('ticket-msg').textContent = ''; syncTicket(); });

const sentText = (o) => `${o.side === 'buy' ? 'Buy' : 'Sell'} ${o.symbol} ${o.status === 'filled' ? 'filled' : 'sent'}.`;
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = Object.fromEntries(new FormData(form));
  $('submit').disabled = true;
  try {
    // The id stays the same if this fails, so pressing again cannot double the order.
    const sent = await api('order', { ...t, requestId });
    requestId = crypto.randomUUID();
    form.dollars.value = form.qty.value = form.limitPrice.value = '';
    $('ticket-msg').className = '';
    $('ticket-msg').textContent = sentText(sent);
    resetPlan();
    await refresh();
  } catch (err) {
    $('ticket-msg').className = 'down';
    $('ticket-msg').textContent = err.message;
  }
  syncTicket();
});

// ---- Signal
function resetPlan(note) {
  const check = el('button', { textContent: 'Check the signal' });
  check.onclick = () => loadPlan(check);
  $('plan').replaceChildren(...(note ? [el('p', { textContent: note })] : []), check);
}
async function loadPlan(button) {
  button.disabled = true;
  button.textContent = 'Checking prices';
  try {
    const p = await api('plan');
    const kids = [el('p', { textContent: p.picks.length ? `Today it holds ${p.picks.join(', ')}.` : 'Nothing is in an uptrend, so it holds cash.' })];
    const ready = p.orders.filter((o) => !o.waiting);
    if (p.orders.length) {
      kids.push(el('ul', { className: 'moves' }, ...p.orders.map((o) => el('li', {},
        el('span', { textContent: `${o.side === 'buy' ? 'Buy' : 'Sell'} ${o.symbol}` }),
        el('span', { textContent: o.waiting ? `${usd(o.dollars)}, needs cash` : `${o.side === 'sell' ? 'about ' : ''}${usd(o.dollars)}` })))));
    } else kids.push(el('p', { className: 'muted', textContent: 'Your holdings already match.' }));
    if (p.blocked && p.orders.length) {
      kids.push(el('p', { className: 'muted', textContent: S.week.over ? 'The week is over, so this is for reference.' : 'Wait for open orders to finish, or cancel them, then check again.' }));
    } else if (ready.length) {
      const go = el('button', { className: 'primary', textContent: `Place ${ready.length} paper order${ready.length > 1 ? 's' : ''}` });
      const ids = ready.map(() => crypto.randomUUID());
      go.onclick = async () => {
        go.disabled = true;
        try {
          for (const [i, o] of ready.entries()) await api('order', { ...o, requestId: ids[i] });
          resetPlan(`${ready.length} order${ready.length > 1 ? 's' : ''} sent.`);
        } catch (e) { resetPlan(e.message); }
        await refresh();
      };
      kids.push(go);
    }
    $('plan').replaceChildren(...kids);
  } catch (e) { resetPlan(e.message); }
}
$('load-plan').onclick = (e) => loadPlan(e.currentTarget);

document.querySelector('[data-start]').onclick = async (e) => {
  const b = e.currentTarget;
  b.disabled = true;
  try { await api('start', {}); await refresh(); } catch (err) { alertUser(err.message); }
  b.disabled = false;
};

let width = 0;
new ResizeObserver(([entry]) => {
  if (S?.curve?.length && Math.abs(entry.contentRect.width - width) > 1) { width = entry.contentRect.width; drawChart($('chart'), S); }
}).observe($('chart'));
refresh();
