/** npm run playthrough  Plays whole games through the real store: explore, meet, train, climb every ring. Counts what each step took. */
import { SPECIES, STARTERS } from '../src/data/companions';
import { ITEMS } from '../src/data/items';
import { RIVALS } from '../src/data/rivals';
import { ZONES } from '../src/data/zones';
import { rungOf, useGame } from '../src/store/gameStore';
import { availableMoves, bestMove, createBattle, makeFighter, makeWild, nextFoe, replaceFainted, takeTurn } from '../src/systems/battleEngine';
import { EXPLORE_ENERGY, isCozy, isNapping, TRAIN_ENERGY } from '../src/systems/care';
import { catchChance, throwOrb } from '../src/systems/catchRate';
import { openFoe } from '../src/systems/encounter';
import { ANSWER, approach, startMeeting, turnedDown } from '../src/systems/meeting';
import { readyPairs, partnersFor } from '../src/systems/combine';
import { pick } from '../src/systems/rng';
import { topLevel } from '../src/systems/save';
import { canEvolve } from '../src/systems/stats';
import { trainedPoints, trainingRoom } from '../src/systems/training';
import type { Companion, Zone } from '../src/types';

const g = () => useGame.getState();
const rng = Math.random;
/** `npm run playthrough -- apart` never combines, to show the game can still be finished that way */
const COMBINE = process.argv[2] !== 'apart';
const party = (): Companion[] => g().party.map((u) => g().companions[u]).filter((c): c is Companion => c !== undefined);

function bout(zone: Zone, rung: number | null): boolean {
  const rival = rung === null ? undefined : RIVALS[zone.id][rung];
  const all = party(); const team = rival ? [...rival.team] : [openFoe(zone, all[0]?.level ?? 1, rng)];
  const levels = team.map((f) => f.level); const hp: Record<string, number> = {};
  const [first, ...bench] = all.filter((c) => !isNapping(c)); const foe = team.shift(); if (!first || !foe) return false;
  let s = createBattle(makeFighter(first), makeWild(foe.species, foe.level)); let won = false;
  for (;;) {
    while (!s.over) s = takeTurn(s, { kind: 'move', move: rng() < 0.7 ? bestMove(s.player, s.wild) : pick(rng, availableMoves(s.player)) }, rng).state;
    hp[s.player.uid] = s.player.hp;
    if (s.over === 'won') { const next = team.shift(); if (!next) { won = true; break; } s = nextFoe(s, makeWild(next.species, next.level)); if (s.over !== 'lost') continue; }
    const sub = bench.shift(); if (!sub) break; s = replaceFainted(s, makeFighter(sub));
  }
  g().finishBout({ outcome: won ? 'won' : 'lost', zoneId: zone.id, rung, foes: won ? levels : levels.slice(0, 1), hp, activeUid: s.player.uid });
  return won;
}

function meet(zone: Zone): void {
  const lead = party()[0]; if (!lead) return;
  if (lead.energy < EXPLORE_ENERGY || isNapping(lead)) g().restParty();
  const r = g().explore(zone.id); if (!r.ok || r.result.kind === 'find') return;
  const e = r.result; const food = () => (g().inventory['berry-snack'] ?? 0) > 0;
  let m = startMeeting(rng, { cozyLead: isCozy(lead), shiny: e.shiny, hasFood: food() }); let failed = 0;
  const end = (outcome: 'caught' | 'parted') => { g().finishMeeting({ outcome, zoneId: zone.id, speciesId: e.speciesId, level: e.level, shiny: e.shiny }); };
  for (;;) {
    if (m.trust < 60 && m.patience > 0) { const right = rng() < 0.8 ? ANSWER[m.mood] : 'play'; if (right === 'snack' && !g().useItem('berry-snack')) { m = approach(m, 'still', food(), rng).meeting; continue; } m = approach(m, right, food(), rng).meeting; continue; }
    if ((g().inventory['cozy-orb'] ?? 0) < 1 && !g().buy('cozy-orb', 'coins', 1).ok) { end('parted'); return; }
    g().useItem('cozy-orb'); const last = m.patience <= 0; const orb = ITEMS['cozy-orb'].effect;
    if (throwOrb(catchChance({ speciesId: e.speciesId, trust: m.trust, orbMultiplier: orb.kind === 'orb' ? orb.multiplier : 1, levelEdge: lead.level - e.level, failedThrows: failed, firstEver: g().counters.catch === 0 }), rng).caught) { end('caught'); return; }
    failed += 1; if (last) { end('parted'); return; } m = turnedDown(m);
  }
}

console.log('| Game | Starter | Hours | Top level | Species | Bouts (lost) | Meetings | Drills | Coins left |\n|---|---|---|---|---|---|---|---|---|');
for (let n = 0; n < 9; n++) {
  const starter = STARTERS[n % 3] ?? 'emberkit'; g().reset(); g().adoptStarter(starter, ''); let bouts = 0; let lost = 0; let meets = 0; let practice = 0; const log: string[] = [];
  for (let step = 0; step < 3000 && g().keepsakes.length < ZONES.length; step++) {
    for (const c of Object.values(g().companions)) if (canEvolve(c)) g().evolve(c.uid);
    for (let p = readyPairs(g().companions)[0]; COMBINE && p; p = readyPairs(g().companions)[0]) g().combine(p.uid, partnersFor(g().companions, p.uid)[0]?.uid ?? '');
    const top = topLevel(g()); const zone = ZONES.find((z) => z.unlockLevel <= top && !g().keepsakes.includes(z.id)); const newest = [...ZONES].reverse().find((z) => z.unlockLevel <= top) ?? ZONES[0]; if (!newest) break;
    // strongest four travel together
    const best = Object.values(g().companions).sort((a, b) => b.level - a.level).slice(0, 4).map((c) => c.uid);
    for (const uid of best) if (!g().party.includes(uid)) { const out = g().party.find((u) => !best.includes(u)); if (out) g().swapWithDen(out, uid); else g().moveToParty(uid); }
    if (best[0]) g().setLead(best[0]);
    if ((g().inventory['berry-snack'] ?? 0) < 2) g().buy('berry-snack', 'coins', 3);
    if (Object.keys(g().companions).length < 4 || step % 4 === 0) { meet(newest); meets++; }
    for (const c of party()) if (trainedPoints(c.training) < trainingRoom(c.level) && c.energy >= TRAIN_ENERGY && !isNapping(c)) { g().train(c.uid, pick(rng, ['atk', 'def', 'spd'] as const), 0.5 + rng() * 0.5); break; }
    g().restParty(); bouts++;
    const rung = zone ? rungOf(g(), zone.id) : 0; const level = zone ? Math.max(...(RIVALS[zone.id][rung]?.team.map((f) => f.level) ?? [0])) : 99;
    const ready = zone !== undefined && level <= top + 1; if (!ready) practice++;
    if (!bout(ready && zone ? zone : newest, ready ? rung : null)) lost++;
    if (zone && g().keepsakes.includes(zone.id)) log.push(`${zone.name} after ${bouts}`);
  }
  const s = g(); console.log(`| ${n + 1} | ${SPECIES[starter].name} | ${s.keepsakes.length} | ${topLevel(s)} | ${Object.values(s.book).filter((b) => b.caught > 0).length} | ${bouts} (${lost}) | ${meets} | ${s.counters.train} | ${s.coins} |`);
  console.log(`  ${log.join(', ')}. Practice bouts ${practice}`);
  if (s.keepsakes.length < ZONES.length) process.exitCode = 1;
}
