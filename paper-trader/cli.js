// The same desk without the page:  node cli.js start | state [file] | plan | follow
import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectAlpaca } from './lib/mcp.js';
import { createDesk } from './lib/desk.js';
import { createDemo } from './lib/demo.js';
import { fileStore } from './server.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* optional */ }
const [command, file] = process.argv.slice(2).filter((a) => a !== '--demo');
const parts = process.argv.includes('--demo') ? createDemo()
  : { broker: connectAlpaca(), store: fileStore(join(ROOT, 'data', 'weeks.json')) };
const desk = createDesk(parts);

const commands = {
  start: () => desk.start(),
  plan: () => desk.plan(),
  state: async () => {
    const state = await desk.state();
    if (!file) return state;
    writeFileSync(file, JSON.stringify({ state, savedAt: new Date().toISOString() }));
    return state.summary;
  },
  /** Place every order the signal can afford right now. Buys that need cash wait for the next run. */
  follow: async () => {
    const plan = await desk.plan();
    if (plan.blocked) throw new Error('Orders are still open or the week is over, so nothing was sent.');
    const sent = [];
    for (const o of plan.orders.filter((x) => !x.waiting)) sent.push(await desk.order({ ...o, requestId: randomUUID() }));
    return { picks: plan.picks, waiting: plan.orders.filter((o) => o.waiting), sent };
  },
};
try {
  if (!Object.hasOwn(commands, command ?? '')) throw new Error(`Use one of: ${Object.keys(commands).join(', ')}`);
  console.log(JSON.stringify(await commands[command](), null, 2));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await parts.broker.close();
}
