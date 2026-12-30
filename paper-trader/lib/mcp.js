import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

// Pinned: this tool can place orders, so its broker adapter should not change by itself.
const DEFAULT = { command: 'uvx', args: ['alpaca-mcp-server==2.4.1'] };

export function unwrap(result) {
  const text = result.content?.find((c) => c.type === 'text')?.text;
  if (result.isError) throw new Error(text || 'The Alpaca MCP server reported an error.');
  let data = result.structuredContent;
  if (!data && text) {
    try { data = JSON.parse(text); } catch { throw new Error(text); }
  }
  // The server wraps payloads in a trust envelope, and lists in { result: [...] }.
  if (data && '_alpaca_mcp_security' in data) data = data.data;
  if (data && Array.isArray(data.result)) data = data.result;
  if (data?.error) {
    const { message, http_status: status, detail } = data.error;
    throw new Error([detail?.message ?? message, status && `(HTTP ${status})`].filter(Boolean).join(' '));
  }
  return data;
}

export function connectAlpaca(server = DEFAULT) {
  let pending = null;
  const open = async () => {
    const client = new Client({ name: 'paper-week', version: '1.0.0' });
    client.onclose = () => { pending = null; };
    await client.connect(new StdioClientTransport({
      ...server,
      // Set last and hard-coded: no .env value can point this tool at real money.
      env: { ...process.env, ALPACA_TOOLSETS: 'account,trading,assets,stock-data', ALPACA_PAPER_TRADE: 'true' },
      stderr: 'ignore',
    }), { timeout: 180_000 }); // first run downloads the server
    return client;
  };
  const get = () => (pending ??= open().catch((e) => {
    pending = null;
    throw e.code === 'ENOENT' ? new Error('uvx was not found. Install uv from https://docs.astral.sh/uv and restart.') : e;
  }));
  return {
    call: async (name, args = {}) => unwrap(await (await get()).callTool({ name, arguments: args })),
    close: async () => { if (pending) await (await pending).close(); },
  };
}
