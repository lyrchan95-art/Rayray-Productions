import { drawChart } from './chart.js';
import { local, renderHoldings, renderOrders, renderResult } from './view.js';

const $ = (id) => document.getElementById(id);
let S = null;

function show(state, sample, savedAt) {
  S = state;
  $('desk').hidden = false;
  $('mode').hidden = !sample;
  $('mode').textContent = 'Sample: invented prices';
  $('stamp').textContent = sample ? 'The real week has not started.' : `Updated ${local.format(new Date(savedAt))}`;
  renderResult(S);
  renderHoldings(S);
  renderOrders(S);
}

async function sample() {
  const res = await fetch('sample.json');
  show(await res.json(), true);
}

let width = 0;
new ResizeObserver(([entry]) => {
  if (S?.curve?.length && Math.abs(entry.contentRect.width - width) > 1) { width = entry.contentRect.width; drawChart($('chart'), S); }
}).observe($('chart'));

const failed = () => { if (!S) $('stamp').textContent = 'The saved results could not be loaded. Reload to try again.'; };
const slow = setTimeout(failed, 10_000);
const db = await globalThis.claude?.use('db');
if (!db) { clearTimeout(slow); failed(); } else {
  db.doc('state/current').onSnapshot((snap) => {
    // Only a confirmed "nothing saved" may show the sample; a cache miss may not.
    if (!snap.exists && snap.metadata?.fromCache) return;
    clearTimeout(slow);
    if (snap.exists) { const d = snap.data(); show(structuredClone(d.state), false, d.savedAt); } else sample().catch(failed);
  }, () => { clearTimeout(slow); failed(); });
}
