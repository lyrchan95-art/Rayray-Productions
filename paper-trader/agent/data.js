// Daily prices from Yahoo's chart endpoint. It is unofficial, so check everything it returns.
export const UNIVERSE = ['SPY', 'QQQ', 'IWM', 'EFA', 'EEM', 'TLT', 'GLD', 'XLE'];
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' });

export function parseChart(json, now) {
  const r = json.chart?.result?.[0];
  if (!r) throw new Error(json.chart?.error?.description ?? 'Yahoo returned no data');
  const q = r.indicators.quote[0];
  const adj = r.indicators.adjclose[0].adjclose;
  const { start, end } = r.meta.currentTradingPeriod.regular;
  const bars = new Map();
  r.timestamp.forEach((t, i) => {
    if (t >= start && now / 1000 < end + 900) return; // today's bar is still moving
    const [o, c, a] = [q.open[i], q.close[i], adj[i]];
    if (![o, c, a].every((v) => v > 0)) return;
    bars.set(day.format(t * 1000), { o, c, ao: (o * a) / c, ac: a });
  });
  const events = (e) => Object.fromEntries(Object.values(e ?? {}).map((x) => [day.format(x.date * 1000), x]));
  return { symbol: r.meta.symbol, bars, dividends: events(r.events?.dividends), splits: events(r.events?.splits) };
}

async function fetchOne(symbol, now) {
  const url = `/v8/finance/chart/${symbol}?period1=1100000000&period2=${Math.floor(now / 1000)}&interval=1d&events=div,split`;
  let last;
  for (const host of ['query1', 'query2', 'query1']) {
    try {
      const res = await fetch(`https://${host}.finance.yahoo.com${url}`, {
        headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseChart(await res.json(), now);
    } catch (e) { last = e; }
  }
  throw new Error(`${symbol}: ${last.message}`);
}

/** Keep only days on which every symbol has a price. */
export function align(series) {
  const dates = [...series[0].bars.keys()].filter((d) => series.every((s) => s.bars.has(d)));
  const col = (k) => Object.fromEntries(series.map((s) => [s.symbol, dates.map((d) => s.bars.get(d)[k])]));
  const newest = series.map((s) => [...s.bars.keys()].at(-1));
  if (new Set(newest).size > 1) throw new Error(`Symbols end on different days: ${newest}`);
  for (const s of series) {
    const a = dates.map((d) => s.bars.get(d).ac);
    const bad = a.findIndex((v, i) => i && Math.abs(v / a[i - 1] - 1) > 0.35);
    if (bad > 0) throw new Error(`${s.symbol} moves over 35% on ${dates[bad]}, which looks like a data error`);
  }
  return {
    dates, open: col('o'), close: col('c'), adjOpen: col('ao'), adjClose: col('ac'),
    dividends: Object.fromEntries(series.map((s) => [s.symbol, s.dividends])),
    splits: Object.fromEntries(series.map((s) => [s.symbol, s.splits])),
  };
}

export const load = async (now = Date.now()) => align(await Promise.all(UNIVERSE.map((s) => fetchOne(s, now))));
