import { createServer } from 'node:http';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { connectAlpaca } from './lib/mcp.js';
import { createDesk } from './lib/desk.js';
import { createDemo } from './lib/demo.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const FILES = {
  '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'],
  '/view.js': ['view.js', 'text/javascript'], '/chart.js': ['chart.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
};

export function fileStore(path) {
  const read = () => {
    try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) {
      if (e.code === 'ENOENT') return [];
      throw e; // a damaged file must not look like "no week yet"
    }
  };
  return {
    get: () => read().at(-1) ?? null,
    add: (week) => {
      const weeks = [...read(), week];
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(`${path}.tmp`, JSON.stringify(weeks, null, 2));
      renameSync(`${path}.tmp`, path);
    },
  };
}

export function createApp({ desk, mode, port }) {
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  const actions = {
    'GET /api/state': async () => ({ mode, ...(desk ? await desk.state() : {}) }),
    'GET /api/plan': () => desk.plan(),
    'POST /api/start': () => desk.start(),
    'POST /api/order': (body) => desk.order(body),
    'POST /api/cancel': (body) => desk.cancel(body.id),
  };
  return createServer(async (req, res) => {
    const send = (code, body, type = 'application/json') => {
      res.writeHead(code, {
        'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'self'; frame-ancestors 'none'",
      });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      // This port can place orders, so other websites open in the browser must not reach it.
      const { host, origin } = req.headers;
      if (!hosts.has(host) || (origin && origin !== `http://${host}`)) return send(403, { error: 'Forbidden' });
      const { pathname } = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && FILES[pathname]) {
        const [name, type] = FILES[pathname];
        return send(200, readFileSync(join(ROOT, 'public', name)), type);
      }
      const action = actions[`${req.method} ${pathname}`];
      if (!action) return send(404, { error: 'Not found' });
      let body = {};
      if (req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Send JSON.' });
        let raw = '';
        for await (const chunk of req) if ((raw += chunk).length > 10_000) return send(413, { error: 'Too large.' });
        body = JSON.parse(raw || '{}');
      }
      return send(200, await action(body));
    } catch (e) {
      return send(400, { error: e.message });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* optional */ }
  const port = Number(process.env.PORT ?? 4173);
  const demo = process.argv.includes('--demo');
  const hasKeys = process.env.ALPACA_API_KEY && process.env.ALPACA_SECRET_KEY;
  const parts = demo ? createDemo()
    : hasKeys ? { broker: connectAlpaca(), store: fileStore(join(ROOT, 'data', 'weeks.json')) } : null;
  const mode = demo ? 'demo' : hasKeys ? 'paper' : 'setup';
  createApp({ desk: parts && createDesk(parts), mode, port }).listen(port, '127.0.0.1', () => {
    console.log(`Paper Week (${mode}) on http://localhost:${port}`);
  });
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => { await parts?.broker.close().catch(() => {}); process.exit(0); });
  }
}
