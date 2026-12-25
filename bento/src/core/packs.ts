import type { PackId, Sticker } from './types'

export interface Pack { id: PackId; name: string; line: string; week: number; tint: string; hero: string[] }
/** `week` is relative to the week the user installed: 0 is live on day one, 1 lands next Friday. */
export const PACKS: Pack[] = [
  { id: 'kawaii', name: 'Kawaii Weekly Pack', line: 'New drops every Friday', week: 0, tint: '#DCCBF2', hero: ['boba', 'panda', 'dango'] },
  { id: 'budget', name: 'Budget Student', line: 'Big flavour, tiny receipts', week: -1, tint: '#FFE3A3', hero: ['pasta', 'katsu', 'sandwich'] },
  { id: 'seoul', name: 'Seoul Street Food', line: 'Sweet, spicy, sticky', week: 1, tint: '#FFC9BC', hero: ['friedchicken', 'kimbap', 'tteokbokki'] },
  { id: 'gym', name: 'High-Protein Gym', line: 'Post-workout, pre-meeting', week: 2, tint: '#C9DDF5', hero: ['steak', 'proteinballs', 'quinoa'] },
  { id: 'brunch', name: 'Cafe Brunch', line: 'Weekend energy on a Tuesday', week: 3, tint: '#D5E6BE', hero: ['croissant', 'raspberry', 'waffle'] },
]
export const DAY = 864e5

/** Start of the drop week (the most recent Friday, local time). */
export function dropFriday(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 2) % 7))
  return d
}
export const weeksSince = (installed: number, now: Date) => Math.round((dropFriday(now).getTime() - dropFriday(new Date(installed)).getTime()) / (7 * DAY))
export const daysToFriday = (now: Date) => 7 - ((now.getDay() + 2) % 7)

/** Peeling never hands out a duplicate. */
export function peel(pack: PackId, owned: string[], all: Sticker[], rnd = Math.random): Sticker | null {
  const left = all.filter(s => s.pack === pack && !owned.includes(s.id))
  return left.length ? left[Math.floor(rnd() * left.length)] : null
}

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const weekday = (d: Date) => DAYS[(d.getDay() + 6) % 7]

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export function nextStreak(s: { last: string; count: number }, now: Date) {
  const today = dayKey(now)
  if (s.last === today) return s
  const y = new Date(now); y.setDate(y.getDate() - 1)
  return { last: today, count: s.last === dayKey(y) ? s.count + 1 : 1 }
}
export function liveStreak(s: { last: string; count: number }, now: Date): number {
  const y = new Date(now); y.setDate(y.getDate() - 1)
  return s.last === dayKey(now) || s.last === dayKey(y) ? s.count : 0
}
