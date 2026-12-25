/** Balance simulation. Run with: npm run sim */
import { SPECIES } from '../src/data/companions';
import { ITEMS } from '../src/data/items';
import { ZONES } from '../src/data/zones';
import { availableMoves, bestMove, createBattle, makeFighter, makeWild, takeTurn } from '../src/systems/battleEngine';
import { catchChance, throwOrb } from '../src/systems/catchRate';
import { pick, pickWeighted, randInt, seededRng, type Rng } from '../src/systems/rng';
import { canEvolve } from '../src/systems/stats';
import { addXp, xpForBattle, xpToNext } from '../src/systems/xpCurve';
import type { Companion, SpeciesId, Zone } from '../src/types';
import { companion } from '../tests/helpers';

const N = Number(process.argv[2] ?? 1000);
/** a casual player: picks a sensible move most of the time, taps anything otherwise */
const SENSIBLE = 0.7;
const LINES: Record<string, SpeciesId[]> = { Emberkit: ['emberkit', 'emberlynx', 'emberlord'], Sproutle: ['sproutle', 'mossback', 'elderoot'], Bubblit: ['bubblit', 'puddlefin', 'tidequeen'] };
const stageAt = (line: SpeciesId[], lv: number): SpeciesId => line[lv >= 18 ? 2 : lv >= 8 ? 1 : 0] ?? 'emberkit';

function fight(c: Companion, wildId: SpeciesId, wildLv: number, rng: Rng) {
  let s = createBattle(makeFighter(c), makeWild(wildId, wildLv, false));
  while (!s.over && s.turn < 200) {
    const move = rng() < SENSIBLE ? bestMove(s.player, s.wild) : pick(rng, availableMoves(s.player));
    s = takeTurn(s, { kind: 'move', move }, rng).state;
  }
  return s;
}
const wildIn = (z: Zone, rng: Rng) => pickWeighted(rng, z.wild.map((w) => ({ value: w.species, weight: w.weight })));

/** weaken to ~45% then throw cozy orbs, as the UI suggests */
function tryCatch(c: Companion, wildId: SpeciesId, lv: number, rng: Rng) {
  let s = createBattle(makeFighter(c), makeWild(wildId, lv, false));
  let throws = 0;
  while (!s.over && throws < 5) {
    if (s.wild.hp / s.wild.maxHp > 0.5) {
      const basics = availableMoves(s.player);
      s = takeTurn(s, { kind: 'move', move: pick(rng, basics) }, rng).state;
      continue;
    }
    const chance = catchChance({ speciesId: wildId, hp: s.wild.hp, maxHp: s.wild.maxHp, orbMultiplier: 1, levelEdge: s.player.level - lv, failedThrows: throws, drowsy: s.wild.status?.id === 'drowsy', firstEver: false });
    throws += 1;
    if (throwOrb(chance, rng).caught) return { caught: true, throws };
    s = takeTurn(s, { kind: 'pass' }, rng).state;
  }
  return { caught: false, throws };
}

console.log(`\nOn-level solo battles, no items, neutral care, ${N} per cell. Zone average must be 55-75%; no single lead may fall below 40%.\n`);
console.log('| Zone | Lead | Win % | Avg turns | Longest | Catch % per encounter | Throws per catch | Flag |');
console.log('|---|---|---|---|---|---|---|---|');
let flags = 0;
for (const z of ZONES) {
  const rows: number[] = [];
  let sumT = 0; let sumC = 0;
  const leads: [string, (lv: number, rng: Rng) => SpeciesId][] = [
    ...Object.entries(LINES).map(([n, l]): [string, (lv: number) => SpeciesId] => [n + ' line', (lv) => stageAt(l, lv)]),
    ['Local friends', (_lv, rng) => pick(rng, z.wild.filter((w) => SPECIES[w.species].rarity !== 'rare').map((w) => w.species))],
  ];
  for (const [label, lead] of leads) {
    const rng = seededRng(7 + z.minLevel);
    let wins = 0, turns = 0, longest = 0, caught = 0, throws = 0;
    for (let i = 0; i < N; i++) {
      const lv = randInt(rng, z.minLevel, z.maxLevel);
      const c = companion(lead(lv, rng), lv);
      const s = fight(c, wildIn(z, rng), lv, rng);
      if (s.over === 'won') wins++;
      turns += s.turn - 1; longest = Math.max(longest, s.turn - 1);
      const t = tryCatch(c, wildIn(z, rng), lv, rng);
      if (t.caught) { caught++; }
      throws += t.throws;
    }
    const w = (100 * wins) / N;
    rows.push(w); sumT += turns / N; sumC += (100 * caught) / N;
    console.log(`| ${z.name} | ${label} | ${w.toFixed(0)} | ${(turns / N).toFixed(1)} | ${longest} | ${((100 * caught) / N).toFixed(0)} | ${(throws / Math.max(1, caught)).toFixed(1)} | |`);
  }
  const avg = rows.reduce((a, b) => a + b, 0) / rows.length;
  const bad = avg < 55 || avg > 75;
  const lopsided = rows.some((r) => r < 40);
  if (lopsided) flags++;
  if (bad) flags++;
  console.log(`| **${z.name}** | **average** | **${avg.toFixed(0)}** | **${(sumT / rows.length).toFixed(1)}** | | **${(sumC / rows.length).toFixed(0)}** | | ${bad ? 'OUT OF RANGE' : lopsided ? 'LOPSIDED LEAD' : 'ok'} |`);
}

console.log('\nCatch chance over 1000 throws (common = Petalit, rare = Shadowmoth)\n');
console.log('| Species | Orb | HP left | Formula | Measured |\n|---|---|---|---|---|');
for (const sp of ['petalit', 'shadowmoth', 'starling'] as SpeciesId[]) for (const orb of ['cozy-orb', 'great-orb', 'ultra-orb'] as const) for (const hp of [100, 25]) {
  const e = ITEMS[orb].effect;
  const chance = catchChance({ speciesId: sp, hp, maxHp: 100, orbMultiplier: e.kind === 'orb' ? e.multiplier : 1, levelEdge: 0, failedThrows: 0, drowsy: false, firstEver: false });
  const rng = seededRng(99);
  let ok = 0;
  for (let i = 0; i < 1000; i++) if (throwOrb(chance, rng).caught) ok++;
  console.log(`| ${SPECIES[sp].name} | ${ITEMS[orb].name} | ${hp}% | ${(chance * 100).toFixed(1)}% | ${(ok / 10).toFixed(1)}% |`);
}

console.log('\nBattles per level (on-level wins, no care bonus)\n');
console.log('| Level | XP needed | XP per win | Battles |\n|---|---|---|---|');
for (const l of [1, 3, 5, 8, 10, 15, 20, 25, 30]) console.log(`| ${l} | ${xpToNext(l)} | ${xpForBattle(l)} | ${(xpToNext(l) / xpForBattle(l)).toFixed(1)} |`);

let lv = 3, xp = 0, battles = 0;
while (!canEvolve({ speciesId: 'emberkit', level: lv })) { const r = addXp(lv, xp, xpForBattle(Math.max(1, lv - 1))); lv = r.level; xp = r.xp; battles++; }
console.log(`\nWins from a new game (Lv 3) to first evolution (Lv 8): ${battles}`);
console.log(flags ? `\n${flags} zone(s) out of range.` : '\nAll zones in range.');
process.exitCode = flags ? 1 : 0;
