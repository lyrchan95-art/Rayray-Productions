import type { StatId } from '../types';
import type { UiIconId } from './ui';

export interface DrillDef { name: string; stat: string; why: string; how: string; icon: UiIconId; tone: string }
export const DRILLS: Record<StatId, DrillDef> = {
  atk: { name: 'Strike drill', stat: 'Attack', why: 'Every move hits harder.', how: 'Strike when the marker crosses the gold. Three swings.', icon: 'bout', tone: 'g-coral' },
  def: { name: 'Guard drill', stat: 'Defense', why: 'Every hit hurts less.', how: 'A blow comes from one side. Block that side before it lands. Six blows.', icon: 'guard', tone: 'g-mint' },
  spd: { name: 'Footwork drill', stat: 'Speed', why: 'Move first in the ring.', how: 'Step on each lit stone as fast as you can. Ten steps.', icon: 'dash', tone: 'g-sky' },
};
