import { LADDER } from '../data/ladders'
import type { LadderId } from '../data/types'
import { addDays, daysInMonth, fromKey, weekday } from './dates'
import type { AppData } from './types'

export function monthStats(d: AppData, day: string) {
  const ym = day.slice(0, 7)
  const total = daysInMonth(day)
  const firstDay = d.startDay.slice(0, 7) === ym ? fromKey(d.startDay).getDate() : 1
  const done = new Set(d.sessions.filter((s) => s.day.startsWith(ym)).map((s) => s.day))
  const planned = total - firstDay + 1
  return { ym, total, firstDay, done, planned, pct: planned > 0 ? Math.min(1, done.size / planned) : 0, offset: weekday(`${ym}-01`) }
}

/** Nights in a row. Tonight not being done yet does not break it. */
export function streak(d: AppData, day: string): number {
  const days = new Set(d.sessions.map((s) => s.day))
  let cur = days.has(day) ? day : addDays(day, -1)
  let n = 0
  while (days.has(cur)) { n++; cur = addDays(cur, -1) }
  return n
}
export function bestStreak(d: AppData): number {
  const days = [...new Set(d.sessions.map((s) => s.day))].sort()
  let best = 0, run = 0, prev = ''
  for (const k of days) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k }
  return best
}
export const reached = (d: AppData, id: LadderId, ex: string) =>
  (LADDER[id].tiers.includes(ex) && d.ladders[id].tier >= LADDER[id].tiers.indexOf(ex))
  || d.sessions.some((s) => s.sets.some((x) => x.ex === ex && !x.fallback))
