import { ANSWER_TO, answerRival, availableMoves, bestMove, blowComing, FULL_SPARK, takeTurn, type BattleState, type Reaction } from '../src/systems/battleEngine';
import { pick, type Rng } from '../src/systems/rng';

export interface Skill { sensible: number; reads: number; good: number; perfect: number; talks: number }
/** picks a sensible move most of the time, reads a bit more than half the blows, and lands one perfect strike in five */
export const CASUAL: Skill = { sensible: 0.7, reads: 0.6, good: 0.45, perfect: 0.2, talks: 0.6 };
/** ignores every prompt: the slowest player we expect to get anywhere */
export const PASSIVE: Skill = { sensible: 0.7, reads: 0, good: 0, perfect: 0, talks: 0 };
export const SHARP: Skill = { sensible: 1, reads: 0.9, good: 0.4, perfect: 0.55, talks: 0.9 };
const REACTIONS: readonly Reaction[] = ['counter', 'dodge', 'brace'];

export function playTurn(s: BattleState, rng: Rng, k: Skill = CASUAL): BattleState {
  const t = rng();
  const timing = t < k.perfect ? 'perfect' : t < k.perfect + k.good ? 'good' : 'plain';
  const read = s.intent.read;
  const reaction = k.reads === 0 || !blowComing(s) || read === 'still' ? null : rng() < k.reads ? ANSWER_TO[read] : pick(rng, REACTIONS.filter((r) => r !== ANSWER_TO[read]));
  const action = s.spark >= FULL_SPARK ? { kind: 'signature' as const } : { kind: 'move' as const, move: rng() < k.sensible ? bestMove(s.player, s.wild) : pick(rng, availableMoves(s.player)) };
  return takeTurn(s, action, rng, { timing, reaction }).state;
}
/** Rivals speak up once, when their companion is about half beaten. */
export const talkBack = (s: BattleState, rng: Rng, k: Skill = CASUAL): BattleState => (k.talks === 0 ? s : answerRival(s, rng() < k.talks).state);
