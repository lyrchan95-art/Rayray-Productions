# Paper Week

A local dashboard that runs a one-week, $1,000 paper-trading test through [Alpaca's official MCP server](https://github.com/alpacahq/alpaca-mcp-server).

```
browser  ->  server.js (localhost)  ->  alpaca-mcp-server (stdio)  ->  Alpaca paper API
```

## Run it

You need Node 20.12+ and [uv](https://docs.astral.sh/uv/).

```bash
npm install
npm run demo        # invented prices, no account
```

For real paper trading, copy `.env.example` to `.env`, add the keys from your Alpaca **Paper** dashboard, then:

```bash
npm start           # http://localhost:4173
```

The first start downloads the MCP server, so allow it a minute. Press **Start the week** when ready.

## Why it is built this way

- **A small server sits behind the page.** Browsers cannot launch an MCP server, and API keys do not belong in a web page. It therefore cannot run on GitHub Pages.
- **$1,000 is a budget inside the paper account.** Paper accounts start at $100,000. This tool tags its orders with the week's id and rebuilds cash and holdings from those orders alone. Open orders reserve their cash. No margin, no shorting.
- **You can close it.** The chart is rebuilt from Alpaca's fills and 15-minute bars each time, so there are no gaps when your laptop was asleep. Only the week's id and dates are saved, in `data/weeks.json`. Keep that file for the week.
- **SPY is the yardstick.** The grey line is the same $1,000 put into SPY at the start.
- **The signal is a daily rule** because free data is IEX-only. It proposes orders; nothing is sent until you press the button.
- **Paper only.** `ALPACA_PAPER_TRADE=true` is hard-coded, and orders are refused unless the account number starts with `PA`.
- **Other sites cannot use it.** It listens on 127.0.0.1 and rejects requests from other origins.

## Limits

- Buying ends after seven days and the result freezes. You can still sell.
- Dividends, fees and splits are not included in the $1,000 figures.
- Paper fills ignore slippage and queue position, so expect them to flatter you.
- Five sessions show whether the process works, not whether a strategy does.

## Tests

`npm test` covers the accounting, budget and API. `npm run test:mcp` drives the real MCP server against a fake Alpaca API.

## Without the page

`node cli.js start | plan | follow | state [file]` runs the same desk from a terminal. `follow` places the signal's orders. `artifact/` is a read-only monitor for claude.ai: it shows the state saved to its database, and holds no keys.

## The self-tuning agent (Yahoo prices, no broker)

`agent/` re-tunes itself every 63 trading days on past data only, and trades a simulated $1,000. The rules in [agent/PROTOCOL.md](agent/PROTOCOL.md) were committed before the first run.

```bash
node agent/backtest.js      # walk-forward test since 2010, writes report.json
node agent/daily.js         # after the US close: fill, mark, decide
```

Behind a proxy, set `NODE_USE_ENV_PROXY=1`. `agent/journal.json` is the forward run's record, so keep it committed.

**Result:** 9.7% a year against 13.9% for SPY, with a smaller worst drop (22% against 34%). No edge shown. The yearly gap was -4.4 points, with a 95% interval of -10.3 to +1.8. Tuned settings kept most of their score on unseen days (Sharpe 0.92 promised, 0.88 delivered), so overfitting was contained.

It makes no use of a language model: a model asked to trade the past may remember it. Yahoo's endpoint is unofficial and can change or stop.
