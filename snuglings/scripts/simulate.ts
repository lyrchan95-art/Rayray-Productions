/** Balance simulation. Run with: npm run sim */
import { SPECIES } from '../src/data/companions';
import { ITEMS } from '../src/data/items';
import { RIVALS, type Foe } from '../src/data/rivals';
import { ZONES } from '../src/data/zones';
import { availableMoves, bestMove, createBattle, makeFighter, makeWild, nextFoe, replaceFainted, takeTurn } from '../src/systems/battleEngine';
import { catchChance, throwOrb } from '../src/systems/catchRate';
import { ANSWER, approach, APPROACHES, startMeeting, turnedDown } from '../src/systems/meeting';
import { addTraining } from '../src/systems/training';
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
  let s = createBattle(makeFighter(c), makeWild(wildId, wildLv));
  while (!s.over && s.turn < 200) {
    const move = rng() < SENSIBLE ? bestMove(s.player, s.wild) : pick(rng, availableMoves(s.player));
    s = takeTurn(s, { kind: 'move', move }, rng).state;
  }
  return s;
}
const wildIn = (z: Zone, rng: Rng) => pickWeighted(rng, z.wild.map((w) => ({ value: w.species, weight: w.weight })));

/** A player who reads the mood right 4 times in 5, and invites with a cozy orb once trust is over 60. */
const READS = 0.8;
function meet(wildId: SpeciesId, edge: number, rng: Rng) {
  let m = startMeeting(rng, { cozyLead: false, shiny: false, hasFood: true });
  let throws = 0;
  for (;;) {
    if (m.trust < 60 && m.patience > 0) { m = approach(m, rng() < READS ? ANSWER[m.mood] : pick(rng, APPROACHES), true, rng).meeting; continue; }
    const last = m.patience <= 0;
    const chance = catchChance({ speciesId: wildId, trust: m.trust, orbMultiplier: 1, levelEdge: edge, failedThrows: throws, firstEver: false });
    throws += 1;
    if (throwOrb(chance, rng).caught) return { caught: true, throws };
    if (last) return { caught: false, throws };
    m = turnedDown(m);
  }
}

/** A whole rival bout: the lead goes first and up to `bench` friends step in after it. */
function bout(party: Companion[], team: readonly Foe[], rng: Rng): boolean {
  const [first, ...bench] = party; const foes = [...team]; const foe = foes.shift();
  if (!first || !foe) return false;
  let s = createBattle(makeFighter(first), makeWild(foe.species, foe.level));
  for (;;) {
    while (!s.over) s = takeTurn(s, { kind: 'move', move: rng() < SENSIBLE ? bestMove(s.player, s.wild) : pick(rng, availableMoves(s.player)) }, rng).state;
    if (s.over === 'won') { const next = foes.shift(); if (!next) return true; s = nextFoe(s, makeWild(next.species, next.level)); if (s.over !== 'lost') continue; }
    const sub = bench.shift(); if (!sub) return false;
    s = replaceFainted(s, makeFighter(sub));
  }
}

console.log(`\nOn-level open bouts, no items, neutral care, ${N} per cell. Zone average must be 55-75%; no single lead may fall below 40%.\n`);
console.log('| Zone | Lead | Win % | Avg turns | Longest | Friends per 100 meetings | Orbs per friend | Flag |');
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
      const t = meet(wildIn(z, rng), 0, rng);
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

console.log('\nInvitation chance over 1000 throws\n');
console.log('| Species | Orb | Trust | Formula | Measured |\n|---|---|---|---|---|');
for (const sp of ['petalit', 'shadowmoth', 'starling'] as SpeciesId[]) for (const orb of ['cozy-orb', 'great-orb', 'ultra-orb'] as const) for (const trust of [8, 68, 98]) {
  const e = ITEMS[orb].effect;
  const chance = catchChance({ speciesId: sp, trust, orbMultiplier: e.kind === 'orb' ? e.multiplier : 1, levelEdge: 0, failedThrows: 0, firstEver: false });
  const rng = seededRng(99);
  let ok = 0;
  for (let i = 0; i < 1000; i++) if (throwOrb(chance, rng).caught) ok++;
  console.log(`| ${SPECIES[sp].name} | ${ITEMS[orb].name} | ${trust} | ${(chance * 100).toFixed(1)}% | ${(ok / 10).toFixed(1)}% |`);
}

console.log('\nRivals: win % for the average starter. "Alone" is the lead at the top level of the rival team. "Trained" adds a full set of drills for that level. "Party" adds two local friends one level lower.\n');
console.log('| Age | Rival | Lv | Alone | Trained | Party | Flag |\n|---|---|---|---|---|---|---|');
for (const z of ZONES) for (const [i, r] of RIVALS[z.id].entries()) {
  const lv = Math.max(...r.team.map((f) => f.level)); const rng = seededRng(31 + i); const wins = [0, 0, 0]; const n = Math.round(N / 2);
  const at = Math.max(3, lv);
  for (let k = 0; k < n; k++) {
    const line = pick(rng, Object.values(LINES)); const me = companion(stageAt(line, at), at);
    let training = me.training; for (const stat of ['atk', 'spd'] as const) training = addTraining({ level: at, training }, stat, 10).training;
    const pals = [0, 1].map(() => companion(pick(rng, z.wild).species, Math.max(1, at - 1)));
    if (bout([me], r.team, rng)) wins[0] = (wins[0] ?? 0) + 1;
    if (bout([{ ...me, training }], r.team, rng)) wins[1] = (wins[1] ?? 0) + 1;
    if (bout([me, ...pals], r.team, rng)) wins[2] = (wins[2] ?? 0) + 1;
  }
  const [a, b, c] = wins.map((w) => Math.round((100 * w) / n)); const last = r.team.length > 1;
  // A single rival is fair alone. The last one needs friends, and must be beatable with them.
  const bad = last ? (c ?? 0) < 55 || (c ?? 0) > 97 : (a ?? 0) < 40 || (a ?? 0) > 95 && i > 0;
  if (bad) flags++;
  console.log(`| ${z.name} | ${r.name} | ${lv} | ${a} | ${b} | ${c} | ${bad ? 'CHECK' : 'ok'} |`);
}

console.log('\nBattles per level (on-level wins, no care bonus)\n');
console.log('| Level | XP needed | XP per win | Battles |\n|---|---|---|---|');
for (const l of [1, 3, 5, 8, 10, 15, 20, 25, 30]) console.log(`| ${l} | ${xpToNext(l)} | ${xpForBattle(l)} | ${(xpToNext(l) / xpForBattle(l)).toFixed(1)} |`);

let lv = 3, xp = 0, battles = 0;
while (!canEvolve({ speciesId: 'emberkit', level: lv })) { const r = addXp(lv, xp, xpForBattle(Math.max(1, lv - 1))); lv = r.level; xp = r.xp; battles++; }
console.log(`\nWins from a new game (Lv 3) to first evolution (Lv 8): ${battles}`);
console.log(flags ? `\n${flags} check(s) out of range.` : '\nAll zones and rivals in range.');
process.exitCode = flags ? 1 : 0;
