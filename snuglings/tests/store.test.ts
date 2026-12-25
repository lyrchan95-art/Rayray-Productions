import { beforeEach, describe, expect, it, vi } from 'vitest';
import { claimableCount, dataOf, rungOf, useGame } from '../src/store/gameStore';
import { newSave, sanitize } from '../src/systems/save';
import { makeFighter } from '../src/systems/battleEngine';
import { trainingRoom } from '../src/systems/training';
import { maxHp } from '../src/systems/stats';
import { companion } from './helpers';

const g = () => useGame.getState();
const lead = () => { const c = g().companions[g().party[0] ?? '']; if (!c) throw new Error('no lead'); return c; };
const caught = (speciesId: 'petalit' | 'starling' = 'petalit') => g().finishMeeting({ outcome: 'caught', zoneId: 'sunpetal-meadow', speciesId, level: 2, shiny: false });
const bout = (outcome: 'won' | 'lost', rung: number | null = null, foes = [1], hp: Record<string, number> = {}) => g().finishBout({ outcome, zoneId: 'sunpetal-meadow', rung, foes, hp, activeUid: g().party[0] ?? '' });

beforeEach(() => { vi.useRealTimers(); g().reset(); g().adoptStarter('emberkit', '  Toast  '); });

describe('store', () => {
  it('adopts once, trims the name and picks quests', () => { expect(lead().nickname).toBe('Toast'); g().adoptStarter('bubblit', 'x'); expect(Object.keys(g().companions)).toHaveLength(1); expect(g().quests.ids).toHaveLength(3); });
  it('a full party sends the new friend to the den, never losing it', () => {
    for (let i = 0; i < 3; i++) expect(caught().wentToDen).toBe(false);
    const r = caught('starling'); expect(r.wentToDen).toBe(true); expect(g().den).toEqual([r.caughtUid]); expect(g().party).toHaveLength(4);
    expect(g().moveToParty(r.caughtUid ?? '').ok).toBe(false);
    expect(g().swapWithDen(g().party[3] ?? '', r.caughtUid ?? '').ok).toBe(true); expect(g().party).toContain(r.caughtUid); expect(g().party).toHaveLength(4);
  });
  it('the last party member cannot be sent away', () => { expect(g().moveToDen(lead().uid).ok).toBe(false); });
  it('refuses purchases it cannot afford and never goes negative', () => { expect(g().buy('ultra-orb', 'coins', 1).ok).toBe(false); expect(g().coins).toBe(60); expect(g().buy('cozy-orb', 'coins', 4).ok).toBe(true); expect(g().coins).toBe(0); expect(g().buy('cozy-orb', 'coins', -4).ok).toBe(false); expect(g().buy('yarn-ball', 'coins', 1).ok).toBe(false); });
  it('tired and napping companions are told what to do, and Rest always fixes it', () => {
    useGame.setState({ companions: { [lead().uid]: { ...lead(), energy: 0, hp: 0 } } });
    expect(g().explore('sunpetal-meadow').ok).toBe(false); expect(g().train(lead().uid, 'atk', 1).ok).toBe(false); expect(g().play(lead().uid, 'yarn-ball').ok).toBe(false);
    g().restParty(); expect(lead().hp).toBeGreaterThan(1); expect(g().explore('sunpetal-meadow').ok).toBe(true);
  });
  it('with no coins, food or orbs the game can still go on', () => {
    useGame.setState({ coins: 0, gems: 0, inventory: { 'yarn-ball': 1, brush: 1 } });
    expect(g().feed(lead().uid, 'porridge').ok).toBe(true); expect(g().explore('sunpetal-meadow').ok).toBe(true);
    const r = bout('won'); expect(r.coins).toBeGreaterThanOrEqual(15); expect(g().buy('cozy-orb', 'coins', 1).ok).toBe(true);
  });
  it('locked zones stay locked until the level is reached', () => { expect(g().explore('ember-ridge').ok).toBe(false); useGame.setState({ companions: { [lead().uid]: { ...lead(), level: 6 } } }); expect(g().explore('ember-ridge').ok).toBe(true); });
  it('evolves at 8, keeps nickname and moves, wakes up healthy, and fills the book', () => {
    expect(g().evolve(lead().uid)).toBeNull();
    const c = { ...lead(), level: 8 }; useGame.setState({ companions: { [c.uid]: { ...c, hp: maxHp(c) / 2 } } });
    expect(g().evolve(c.uid)).toBe('emberlynx'); expect(lead().nickname).toBe('Toast'); expect(lead().hp).toBe(maxHp(lead())); expect(lead().moves).toEqual(c.moves); expect(g().book.emberlynx?.caught).toBe(1);
  });
  it('only the next rival in line moves you up, and the fifth brings the lost hour once', () => {
    bout('won', null); bout('won', 3); expect(rungOf(g(), 'sunpetal-meadow')).toBe(0);
    const hours = [0, 1, 2, 3, 4, 4, 0].map((rung) => bout('won', rung).keepsake);
    expect(hours).toEqual([null, null, null, null, 'sunpetal-meadow', null, null]); expect(rungOf(g(), 'sunpetal-meadow')).toBe(5);
  });
  it('meeting companions never touches health, bouts or the ladder', () => {
    const hp = lead().hp; caught(); g().finishMeeting({ outcome: 'parted', zoneId: 'sunpetal-meadow', speciesId: 'petalit', level: 2, shiny: false });
    expect(lead().hp).toBeGreaterThanOrEqual(hp); expect(g().counters.win).toBe(0); expect(rungOf(g(), 'sunpetal-meadow')).toBe(0); expect(g().party).toHaveLength(2);
  });
  it('drills raise a stat for good, count in the ring, survive a save and can be started over', () => {
    const before = makeFighter(lead());
    const r = g().train(lead().uid, 'atk', 1); expect(r.ok && r.result.gained).toBe(2);
    expect(makeFighter(lead()).atk).toBeGreaterThan(before.atk); expect(makeFighter(lead()).def).toBe(before.def);
    expect(g().importSave(g().exportSave()).ok).toBe(true); expect(lead().training).toEqual({ atk: 2, def: 0, spd: 0 });
    useGame.setState({ companions: { [lead().uid]: { ...lead(), energy: 100 } } });
    const again = g().train(lead().uid, 'atk', 1); expect(again.ok && again.result.gained).toBe(trainingRoom(lead().level) - 2);
    g().retrain(lead().uid); expect(lead().training).toEqual({ atk: 0, def: 0, spd: 0 });
  });
  it('losing still gives xp and takes nothing', () => { const coins = g().coins; const r = bout('lost', 0, [5], { [lead().uid]: 0 }); expect(r.xp[0]?.gained).toBeGreaterThan(0); expect(g().coins).toBe(coins); expect(lead().hp).toBe(0); });
  it('gift: once a day, and a missed week keeps your place', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2030, 0, 1, 12)); g().reset(); g().adoptStarter('emberkit', '');
    expect(g().claimGift()).not.toBeNull(); expect(g().claimGift()).toBeNull();
    vi.setSystemTime(new Date(2030, 0, 9, 9)); g().tick(); expect(claimableCount(g())).toBeGreaterThan(0); expect(g().claimGift()?.coins).toBe(60);
  });
  it('quests pay once, then the bonus once', () => {
    useGame.setState({ quests: { ...g().quests, progress: { feed: 9, play: 9, groom: 9, train: 9, rest: 9, win: 9, catch: 9, explore: 9, evolve: 9, combine: 0, shiny: 0, spend: 0 } } });
    const before = g().coins; for (const id of g().quests.ids) { expect(g().claimQuest(id)).not.toBeNull(); expect(g().claimQuest(id)).toBeNull(); }
    expect(g().claimQuestBonus()).not.toBeNull(); expect(g().claimQuestBonus()).toBeNull(); expect(g().coins).toBeGreaterThan(before);
  });
  it('always keeps one starter move equipped', () => { const c = lead(); expect(g().toggleMove(c.uid, 'nuzzle-bump').ok).toBe(true); expect(g().toggleMove(c.uid, 'ember-puff').ok).toBe(false); });
});

describe('save and load', () => {
  it('round-trips', () => { caught(); const text = g().exportSave(); const before = dataOf(g()); g().reset(); expect(g().started).toBe(false); expect(g().importSave(text).ok).toBe(true); expect(g().party).toEqual(before.party); expect(g().coins).toBe(before.coins); });
  it('repairs broken saves instead of crashing', () => {
    for (const junk of [null, 5, 'x', [], {}, { started: true }, { started: true, companions: { a: { speciesId: 'dragon' } } }]) expect(sanitize(junk, 1).started).toBe(false);
    const c = companion('petalit', 5);
    const s = sanitize({ ...newSave(0), started: true, coins: -50, gems: Number.NaN, companions: { a: { ...c, level: 999, hp: -4, moves: ['nope'] }, b: c, d: c, e: c, f: c, g: c }, party: ['a', 'a', 'ghost', 'b', 'd', 'e', 'f'], den: ['a'], inventory: { 'cozy-orb': 5000, junk: 3 }, lastTick: 9e14 }, 1000);
    expect(s.coins).toBe(0); expect(s.party).toEqual(['a', 'b', 'd', 'e']); expect(s.den).toEqual(['f', 'g']); expect(s.companions.a?.level).toBe(40); expect(s.companions.a?.hp).toBe(0); expect(s.companions.a?.moves.length).toBeGreaterThan(0); expect(s.inventory['cozy-orb']).toBe(99); expect(s.lastTick).toBe(1000);
  });
  it('import refuses nonsense and leaves the game alone', () => { const n = lead().nickname; for (const t of ['', '{}', 'hello', '{"snuglings":1,"data":{}}']) expect(g().importSave(t).ok).toBe(false); expect(lead().nickname).toBe(n); });
});
