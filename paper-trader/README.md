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
