import { EX } from '../data/exercises'
import { rangeFor } from '../data/ladders'
import type { LadderId } from '../data/types'
import { SESSION_SECONDS, trimToFit } from './sessionBuilder'
import type { ActiveSession, SessionLog, SessionPlan, SetLog, Step } from './types'

/** The live workout as pure functions. Times are clock times, so a locked phone never breaks them. */
export const begin = (plan: SessionPlan, now: number): ActiveSession => ({
  plan, startedAt: now, pausedMs: 0, idx: 0, stepStartedAt: now, logs: {}, extraRest: 0, pain: [], trimmed: 0,
})
export const elapsed = (a: ActiveSession, now: number) =>
  Math.max(0, (a.pausedAt ?? now) - a.startedAt - a.pausedMs) / 1000
export const stepElapsed = (a: ActiveSession, now: number) => Math.max(0, (a.pausedAt ?? now) - a.stepStartedAt) / 1000
/** Left open for hours, so its clock no longer means anything. */
export const isStale = (a: ActiveSession, now: number) => now - a.stepStartedAt > 2 * 3600_000
export const isOver = (a: ActiveSession) => a.idx >= a.plan.steps.length
export const stepLength = (a: ActiveSession, s: Step) => (s.kind === 'set' ? 0 : s.seconds + (s.kind === 'rest' ? a.extraRest : 0))

export function progressOf(a: ActiveSession): number {
  const work = (s: Step) => s.kind !== 'rest'
  const all = a.plan.steps.filter(work).length
  return all ? a.plan.steps.slice(0, a.idx).filter(work).length / all : 1
}

export function advance(a: ActiveSession, now: number): ActiveSession {
  let next: ActiveSession = { ...a, idx: a.idx + 1, stepStartedAt: now, extraRest: 0 }
  const s = next.plan.steps[next.idx]
  const before = a.plan.steps[a.idx]
  // At the start of each round, drop later rounds that no longer fit in 15 minutes
  if (s?.kind === 'set' && !(before.kind === 'rest' && !before.long)) {
    const t = trimToFit(next.plan.steps, next.idx, SESSION_SECONDS - elapsed(next, now))
    if (t.removed) next = { ...next, plan: { ...next.plan, steps: t.steps }, trimmed: next.trimmed + t.removed }
  }
  return next
}

/** Later sets of a ladder change to its easier move. */
function easeOff(a: ActiveSession, ladder: LadderId, from: number): ActiveSession {
  const steps = a.plan.steps.map((s, i): Step => {
    if (i < from || s.kind !== 'set' || s.slot.ladder !== ladder || s.slot.isFallback || !s.slot.fallbackEx) return s
    const [min, max] = rangeFor(ladder, s.slot.fallbackEx)
    return { ...s, slot: { ...s.slot, ex: s.slot.fallbackEx, min, max, target: Math.round((min + max) / 2), tempoStep: 0, isFallback: true } }
  })
  return { ...a, plan: { ...a.plan, steps } }
}

export function logSet(a: ActiveSession, reps: number, now: number): ActiveSession {
  const s = a.plan.steps[a.idx]
  if (s?.kind !== 'set') return a
  const log: SetLog = { ladder: s.slot.ladder, ex: s.slot.ex, reps, ...(s.slot.isFallback ? { fallback: true } : {}) }
  return advance(relevel({ ...a, logs: { ...a.logs, [a.idx]: log } }, a.idx), now)
}
/** Safe landing: if the first set falls short of the minimum, the rest use the easier move. */
function relevel(a: ActiveSession, idx: number): ActiveSession {
  const s = a.plan.steps[idx], log = a.logs[idx]
  if (s.kind !== 'set' || !log || log.fallback || log.reps >= s.slot.min) return a
  const first = a.plan.steps.findIndex((x) => x.kind === 'set' && x.slot.ladder === s.slot.ladder)
  return first === idx ? easeOff(a, s.slot.ladder, idx + 1) : a
}
/** Fixes a logged number during the rest that follows. */
export const editLog = (a: ActiveSession, idx: number, reps: number): ActiveSession =>
  a.logs[idx] ? relevel({ ...a, logs: { ...a.logs, [idx]: { ...a.logs[idx], reps } } }, idx) : a

export const hasEasier = (a: ActiveSession) => {
  const s = a.plan.steps[a.idx]
  return s?.kind === 'set' && !s.slot.isFallback && !!s.slot.fallbackEx
}
/** Swaps to the easier move, or drops the move for tonight if there is none. */
export function reportPain(a: ActiveSession, now: number): ActiveSession {
  const s = a.plan.steps[a.idx]
  if (s?.kind !== 'set') return a
  const ladder = s.slot.ladder
  const marked: ActiveSession = { ...a, pain: [...new Set([...a.pain, ladder])] }
  if (hasEasier(a)) return { ...easeOff(marked, ladder, a.idx), stepStartedAt: now }
  const steps = a.plan.steps.filter((x, i) => i <= a.idx || x.kind !== 'set' || x.slot.ladder !== ladder)
  return advance({ ...marked, plan: { ...a.plan, steps } }, now)
}

export const pause = (a: ActiveSession, now: number): ActiveSession => (a.pausedAt ? a : { ...a, pausedAt: now })
export function resume(a: ActiveSession, now: number): ActiveSession {
  if (!a.pausedAt) return a
  const gap = now - a.pausedAt
  return { ...a, pausedAt: undefined, pausedMs: a.pausedMs + gap, stepStartedAt: a.stepStartedAt + gap }
}
export const endNow = (a: ActiveSession): ActiveSession => ({ ...a, idx: a.plan.steps.length })

/** Moves whose every set reached the top of the range, so we ask if the tempo was clean. */
export function topped(a: ActiveSession): { ladder: LadderId; ex: string }[] {
  const out = new Map<LadderId, { ex: string; ok: boolean }>()
  for (const l of Object.values(a.logs)) {
    const ok = !l.fallback && l.reps >= rangeFor(l.ladder, l.ex)[1]
    out.set(l.ladder, { ex: l.ex, ok: (out.get(l.ladder)?.ok ?? true) && ok })
  }
  return [...out].filter(([l, v]) => v.ok && !a.pain.includes(l)).map(([ladder, v]) => ({ ladder, ex: v.ex }))
}

export function toLog(a: ActiveSession, extra: Pick<SessionLog, 'effort' | 'unclean'> & { seconds: number }): Omit<SessionLog, 'changes'> {
  return {
    day: a.plan.day, night: a.plan.night, startedAt: a.startedAt, seconds: Math.round(Math.min(extra.seconds, 3 * 3600)),
    sets: Object.entries(a.logs).sort(([x], [y]) => +x - +y).map(([, l]) => l),
    plannedSets: a.plan.steps.filter((s) => s.kind === 'set').length + a.trimmed * 2,
    effort: extra.effort, unclean: extra.unclean, pain: a.pain.length ? a.pain : undefined,
    deload: a.plan.deload || undefined, eased: a.plan.eased || undefined,
  }
}
export const unitWord = (ex: string) => (EX[ex].mode === 'hold' ? 'seconds' : 'reps')
