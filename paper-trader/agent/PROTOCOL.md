# Test rules, fixed before the first run

**Agent.** A self-tuning rule. Every 63 trading days it scores 48 variants of one idea (hold the
strongest ETFs that are in an uptrend) on the past five years only, then trades the winner until the next tuning.

**Variants.** Momentum window 21, 63, 126 or 252 days. Hold 2 or 3. Trend filter 50 or 200 days.
Check for trades every 1, 5 or 21 days. Universe: SPY QQQ IWM EFA EEM TLT GLD XLE.

**Guards against overfitting**
1. Walk-forward: every reported day was traded with settings chosen from earlier days only.
2. A variant's score is averaged with its neighbours on the grid, so a lone lucky setting cannot win.
3. The current variant is kept unless another beats it by 0.10 of Sharpe ratio.
4. Decide at the close, trade at the next open, pay 0.05% per trade. Idle cash earns nothing.
5. One run. These rules are not changed after seeing results. Any later idea is a new, separately reported test.

**Comparisons.** SPY; all eight ETFs equally weighted, rebalanced every 63 days; the untuned 63/50/3 rule
checked daily; and the variant that looks best in hindsight, which is not achievable and is shown to size the overfitting.

**Verdict.** The agent has shown an edge over SPY only if the 95% block-bootstrap interval (21-day blocks) of its
yearly return difference lies above zero. Otherwise the answer is "not shown".

**Known bias.** The ETF list and the momentum idea were chosen today, with knowledge of how markets went. No test on
past data removes that. Only the forward paper run is free of it.
