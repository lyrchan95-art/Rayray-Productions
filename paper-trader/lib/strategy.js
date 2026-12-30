// A deliberately plain daily rule: hold the three strongest ETFs that are in an
// uptrend. It only needs end-of-day prices, which is what the free data is good for.
export const UNIVERSE = {
  SPY: 'S&P 500', QQQ: 'Nasdaq 100', IWM: 'US small caps', EFA: 'Developed markets',
  EEM: 'Emerging markets', TLT: 'Long Treasuries', GLD: 'Gold', XLE: 'US energy',
};
export const RULE = { hold: 3, weight: 0.3, momentumDays: 63, trendDays: 50, minTrade: 25 };

export function rank(dailyCloses) {
  return Object.keys(UNIVERSE)
    .filter((s) => (dailyCloses[s]?.length ?? 0) > RULE.momentumDays)
    .map((symbol) => {
      const c = dailyCloses[symbol];
      const last = c.at(-1);
      const sma = c.slice(-RULE.trendDays).reduce((a, b) => a + b, 0) / RULE.trendDays;
      return { symbol, name: UNIVERSE[symbol], momentum: last / c.at(-1 - RULE.momentumDays) - 1, uptrend: last > sma };
    })
    .sort((a, b) => b.momentum - a.momentum);
}

/** Orders that move ETF holdings to the rule's targets. Other tickers are left alone. */
export function propose({ ranking, positions, prices, equity, freeCash }) {
  const picks = ranking.filter((r) => r.uptrend && r.momentum > 0).slice(0, RULE.hold).map((r) => r.symbol);
  const orders = [];
  let cash = freeCash;
  const gap = {};
  // Only judge symbols that were ranked: missing data must never read as "sell".
  for (const { symbol } of ranking) {
    const qty = positions[symbol]?.qty ?? 0;
    const price = prices[symbol];
    if (!price) continue;
    const target = picks.includes(symbol) ? equity * RULE.weight : 0;
    const diff = target - qty * price;
    if (target === 0 && qty > 0) orders.push({ side: 'sell', type: 'market', symbol, qty, dollars: qty * price });
    else if (diff <= -RULE.minTrade) orders.push({ side: 'sell', type: 'market', symbol, qty: Math.min(qty, -diff / price), dollars: -diff });
    else if (diff >= RULE.minTrade) gap[symbol] = diff;
  }
  for (const symbol of picks) {
    if (!gap[symbol]) continue;
    const dollars = Math.floor(gap[symbol] * 100) / 100;
    const ready = dollars <= cash;
    if (ready) cash -= dollars;
    orders.push({ side: 'buy', type: 'market', symbol, dollars, waiting: !ready });
  }
  return { picks, orders };
}
