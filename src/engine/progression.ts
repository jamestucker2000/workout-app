import { LADDER, LADDERS, rangeFor } from '../data/ladders'
import { EX } from '../data/exercises'
import type { LadderId, Tempo } from '../data/types'
import { addDays, daysBetween, mondayOf } from './dates'
import type { AppData, Change, LadderState, SessionLog, SetLog, Settings } from './types'

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const HANDSTAND_TIER = 3

export const freshLadder = (id: LadderId, tier = 0): LadderState => ({
  tier, target: rangeFor(id, LADDER[id].tiers[tier])[0], topStreak: 0, lowStreak: 0, stall: 0, tempoStep: 0,
})
export const freshLadders = () =>
  Object.fromEntries(LADDERS.map((l) => [l.id, freshLadder(l.id)])) as Record<LadderId, LadderState>

/** Highest tier the settings allow. */
export function maxTier(id: LadderId, s: Settings): number {
  const ids = LADDER[id].tiers
  if (id === 'shoulders' && !s.handstands) return HANDSTAND_TIER - 1
  // The last two biceps tiers hang from a table.
  if (id === 'biceps' && !s.table) return 1
  return ids.length - 1
}
export const currentEx = (id: LadderId, st: LadderState, s: Settings) => LADDER[id].tiers[Math.min(st.tier, maxTier(id, s))]

/** Adds the plateau steps to the slow, lowering phase, wherever it sits in the rep. */
export function tempoFor(exId: string, step: 0 | 1 | 2): Tempo {
  const t = [...EX[exId].tempo] as Tempo
  if (EX[exId].mode !== 'reps' || step === 0) return t
  const slow = t[2] > t[0] ? 2 : 0
  t[slow] += 1
  if (step === 2) t[1] += 1
  return t
}

/** One ladder's result after a session. Pure. */
export function progressLadder(
  id: LadderId, st: LadderState, sets: SetLog[],
  o: { day: string; clean: boolean; effort?: SessionLog['effort']; pain: boolean; settings: Settings },
): { next: LadderState; change?: Change } {
  const top = maxTier(id, o.settings)
  const tier = Math.min(st.tier, top)
  const exId = LADDER[id].tiers[tier]
  const [min, max] = rangeFor(id, exId)
  const hold = EX[exId].mode === 'hold'

  if (o.pain) {
    const t = Math.max(0, tier - 1)
    return {
      next: { ...freshLadder(id, t), painUntil: addDays(o.day, 7) },
      change: t < tier ? { ladder: id, kind: 'down', ex: LADDER[id].tiers[t] } : undefined,
    }
  }
  const real = sets.filter((s) => !s.fallback && s.ex === exId)
  if (!real.length) return { next: st }
  const reps = real.map((s) => s.reps)
  const lowest = Math.min(...reps)
  const next: LadderState = { ...st, tier }
  const blocked = !!st.painUntil && o.day < st.painUntil

  // Step back: below the minimum in two sessions in a row
  if (lowest < min) {
    next.topStreak = 0
    next.lowStreak = st.lowStreak + 1
    next.stall = st.stall + 1
    next.target = min
    if (next.lowStreak >= 2 && tier > 0) {
      const ex = LADDER[id].tiers[tier - 1]
      const [lo, hi] = rangeFor(id, ex)
      return { next: { ...freshLadder(id, tier - 1), target: Math.round((lo + hi) / 2) }, change: { ladder: id, kind: 'down', ex } }
    }
    return { next }
  }
  next.lowStreak = 0

  // Level up: top of the range on every set, clean, twice in a row.
  // A long night can leave one set of a move, and that still counts, or the ladder would freeze.
  const enoughSets = real.length === sets.length
  if (enoughSets && lowest >= max && o.clean) {
    next.topStreak = st.topStreak + 1
    next.stall = 0
    next.target = max
    if (next.topStreak >= 2 && !blocked) {
      if (tier < top) {
        const ex = LADDER[id].tiers[tier + 1]
        return { next: freshLadder(id, tier + 1), change: { ladder: id, kind: 'up', ex } }
      }
      // The backpack gets heavier instead of slower
      if (id === 'bicepsPack') return { next: freshLadder(id, tier), change: { ladder: id, kind: 'load', ex: exId } }
      if (st.tempoStep < 2 && !hold) {
        const step = (st.tempoStep + 1) as 1 | 2
        return { next: { ...freshLadder(id, tier), tempoStep: step }, change: { ladder: id, kind: 'tempo', ex: exId } }
      }
    }
    return { next }
  }
  next.topStreak = 0

  if (lowest >= st.target) {
    // Nothing left in the tank: repeat the target instead of raising it
    const bump = (hold ? 3 : 1) * (o.effort === 'easy' ? 2 : o.effort === 'max' ? 0 : 1)
    next.target = clamp(Math.max(st.target, lowest) + bump, min, max)
    next.stall = 0
    return { next }
  }
  next.stall = st.stall + 1
  if (next.stall >= 4 && !hold && st.tempoStep < 2 && id !== 'bicepsPack') {
    next.tempoStep = (st.tempoStep + 1) as 1 | 2
    next.stall = 0
    next.target = clamp(st.target - 2, min, max)
    return { next, change: { ladder: id, kind: 'tempo', ex: exId } }
  }
  return { next }
}

/** Every seventh training week is lighter. */
export const isScheduledDeload = (startDay: string, day: string) =>
  Math.floor(daysBetween(mondayOf(startDay), day) / 7) % 7 === 6

export const isDeload = (d: AppData, day: string) =>
  isScheduledDeload(d.startDay, day) || (!!d.deloadUntil && day < d.deloadUntil)

export function isEased(d: AppData, day: string): boolean {
  if (d.easeUntil && day < d.easeUntil) return true
  const last = d.sessions[d.sessions.length - 1]
  return !!last && daysBetween(last.day, day) >= 10
}

/** Applies a finished session to the saved data. Pure. */
export function finishSession(d: AppData, log: Omit<SessionLog, 'changes'>): AppData {
  const ladders = { ...d.ladders }
  const changes: Change[] = []
  const used = [...new Set(log.sets.map((s) => s.ladder).concat(log.pain ?? []))]
  for (const id of used) {
    const pain = !!log.pain?.includes(id)
    // Lighter weeks do not count for or against you.
    if ((log.deload || log.eased) && !pain) continue
    const r = progressLadder(id, ladders[id], log.sets.filter((s) => s.ladder === id), {
      day: log.day, clean: !log.unclean?.includes(id), effort: log.effort, pain, settings: d.settings,
    })
    ladders[id] = r.next
    if (r.change) changes.push(r.change)
  }
  const out: AppData = { ...d, ladders, sessions: [...d.sessions, { ...log, changes }], active: undefined }

  const last = d.sessions[d.sessions.length - 1]
  if (last && daysBetween(last.day, log.day) >= 10) out.easeUntil = addDays(log.day, 7)

  const stalled = used.filter((id) => ladders[id].stall >= 3)
  if (stalled.length >= 3 && !log.deload) {
    out.deloadUntil = addDays(log.day, 8)
    for (const id of Object.keys(ladders) as LadderId[]) ladders[id] = { ...ladders[id], stall: 0 }
  }
  return out
}

/** Starting tier from a test of clean reps (or seconds) on a reference move. */
export function placeFromTest(id: LadderId, testTier: number, result: number, settings: Settings): LadderState {
  const [min, max] = rangeFor(id, LADDER[id].tiers[testTier])
  let tier = testTier
  if (result < min) tier -= 1
  else if (result >= max * 1.6) tier += 1
  tier = clamp(tier, 0, maxTier(id, settings))
  const [lo, hi] = rangeFor(id, LADDER[id].tiers[tier])
  const base = freshLadder(id, tier)
  if (tier === testTier) base.target = clamp(Math.round(result * 0.7), lo, hi)
  if (tier < testTier) base.target = Math.round((lo + hi) / 2)
  return base
}
