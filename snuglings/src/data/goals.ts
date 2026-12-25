import type { CounterId, Reward } from '../types';

export interface QuestDef { id: string; label: string; counter: CounterId; goal: number; reward: Reward; minLevel: number }

/** Three of these are chosen each day: one care, one explore, one of either. */
export const CARE_QUESTS: readonly QuestDef[] = [
  { id: 'feed-3', label: 'Share 3 snacks', counter: 'feed', goal: 3, reward: { coins: 40, gems: 0 }, minLevel: 1 },
  { id: 'play-3', label: 'Play together 3 times', counter: 'play', goal: 3, reward: { coins: 40, gems: 0 }, minLevel: 1 },
  { id: 'groom-2', label: 'Brush someone twice', counter: 'groom', goal: 2, reward: { coins: 30, gems: 0 }, minLevel: 1 },
  { id: 'train-2', label: 'Finish 2 drills', counter: 'train', goal: 2, reward: { coins: 40, gems: 0 }, minLevel: 1 },
];
export const ADVENTURE_QUESTS: readonly QuestDef[] = [
  { id: 'win-3', label: 'Win 3 bouts', counter: 'win', goal: 3, reward: { coins: 60, gems: 1 }, minLevel: 1 },
  { id: 'catch-1', label: 'Befriend 1 companion', counter: 'catch', goal: 1, reward: { coins: 50, gems: 1 }, minLevel: 1 },
  { id: 'catch-2', label: 'Befriend 2 companions', counter: 'catch', goal: 2, reward: { coins: 80, gems: 1 }, minLevel: 6 },
  { id: 'explore-5', label: 'Go exploring 5 times', counter: 'explore', goal: 5, reward: { coins: 60, gems: 1 }, minLevel: 1 },
];
export const QUEST_LIST: readonly QuestDef[] = [...CARE_QUESTS, ...ADVENTURE_QUESTS];
/** Bonus for finishing all three on one day. */
export const QUEST_BONUS: Reward = { coins: 50, gems: 2 };

/** A seven-gift loop. Missing a day keeps your place: nothing resets. */
export const DAILY_GIFTS: readonly Reward[] = [
  { coins: 50, gems: 0, items: { 'cozy-orb': 2 } },
  { coins: 60, gems: 1, items: { 'honey-cake': 1 } },
  { coins: 70, gems: 0, items: { 'mini-potion': 2 } },
  { coins: 80, gems: 1, items: { 'great-orb': 2 } },
  { coins: 90, gems: 0, items: { 'veggie-bento': 2 } },
  { coins: 100, gems: 2, items: { 'power-snack': 1, 'guard-cookie': 1 } },
  { coins: 150, gems: 4, items: { 'ultra-orb': 1, 'star-fruit': 1 } },
];

export type AchievementMetric = CounterId | 'species' | 'level' | 'zones' | 'keepsakes';
export interface AchievementDef { id: string; name: string; description: string; metric: AchievementMetric; goal: number; reward: Reward }

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first-friend', name: 'Two Is Company', description: 'Befriend your first wild companion', metric: 'catch', goal: 1, reward: { coins: 50, gems: 1 } },
  { id: 'first-glow', name: 'All Grown Up', description: 'Evolve a companion', metric: 'evolve', goal: 1, reward: { coins: 100, gems: 3 } },
  { id: 'combine-1', name: 'Better Together', description: 'Combine two of the same companion', metric: 'combine', goal: 1, reward: { coins: 100, gems: 3 } },
  { id: 'wins-10', name: 'Known at the Ring', description: 'Win 10 bouts', metric: 'win', goal: 10, reward: { coins: 100, gems: 1 } },
  { id: 'wins-50', name: 'Pillow Fort General', description: 'Win 50 bouts', metric: 'win', goal: 50, reward: { coins: 300, gems: 4 } },
  { id: 'feed-25', name: 'Snack Whisperer', description: 'Share 25 snacks', metric: 'feed', goal: 25, reward: { coins: 120, gems: 1 } },
  { id: 'groom-20', name: 'Very Good Hair', description: 'Brush 20 times', metric: 'groom', goal: 20, reward: { coins: 120, gems: 1 } },
  { id: 'species-6', name: 'Full Sofa', description: 'Collect 6 kinds of companion', metric: 'species', goal: 6, reward: { coins: 150, gems: 2 } },
  { id: 'species-12', name: 'Need a Bigger Sofa', description: 'Collect 12 kinds', metric: 'species', goal: 12, reward: { coins: 300, gems: 4 } },
  { id: 'species-24', name: 'Out of Sofas', description: 'Collect 24 kinds', metric: 'species', goal: 24, reward: { coins: 600, gems: 10 } },
  { id: 'species-all', name: 'Everyone Is Here', description: 'Collect all 39 kinds', metric: 'species', goal: 39, reward: { coins: 1000, gems: 20 } },
  { id: 'zones-3', name: 'Off the Quilt\'s Edge', description: 'Open 3 zones', metric: 'zones', goal: 3, reward: { coins: 150, gems: 2 } },
  { id: 'level-20', name: 'Twenty Candles', description: 'Raise a companion to Lv 20', metric: 'level', goal: 20, reward: { coins: 300, gems: 4 } },
  { id: 'shiny-1', name: 'Something Glitters', description: 'Befriend a sparkling companion', metric: 'shiny', goal: 1, reward: { coins: 200, gems: 5 } },
  { id: 'keepsakes-5', name: 'The Clock Strikes', description: 'Find all 5 lost hours', metric: 'keepsakes', goal: 5, reward: { coins: 500, gems: 10 } },
];
