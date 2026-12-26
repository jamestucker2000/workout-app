import { describe, expect, it } from 'vitest'
import { rangeFor } from '../src/data/ladders'
import { SESSION_SECONDS, buildSession, setSeconds } from '../src/engine/sessionBuilder'
import { advance, begin, editLog, elapsed, endNow, isOver, logSet, pause, progressOf, reportPain, resume, stepLength, toLog, topped } from '../src/engine/session'
import type { ActiveSession } from '../src/engine/types'
import { freshData } from '../src/storage/store'

const MON = '2026-12-28', T0 = 1_800_000_000_000
const start = (night: Parameters<typeof buildSession>[2] = 'upperA') => begin(buildSession(freshData('2026-12-21'), MON, night), T0)
const toSet = (a: ActiveSession, now = T0) => { while (!isOver(a) && a.plan.steps[a.idx].kind !== 'set') a = advance(a, now); return a }
/** Plays a whole session. `slow` stretches every set. */
function play(slow: number) {
  let a = start(), now = T0, guard = 0
  while (!isOver(a) && guard++ < 500) {
    const s = a.plan.steps[a.idx]
    now += (s.kind === 'set' ? setSeconds(s.slot) * slow : stepLength(a, s)) * 1000
    a = s.kind === 'set' ? logSet(a, s.slot.target, now) : advance(a, now)
  }
  return { a, now }
}

describe('live session', () => {
  it('finishes a normal night inside 30 minutes with every set logged', () => {
    const { a, now } = play(1)
    expect(elapsed(a, now)).toBeLessThanOrEqual(SESSION_SECONDS + 30)
    expect(a.trimmed).toBe(0)
    expect(Object.keys(a.logs).length).toBe(toLog(a, { seconds: 1 }).plannedSets)
    expect(progressOf(a)).toBe(1)
  })
  it('drops later rounds when running late, and still cools down', () => {
    const { a, now } = play(3)
    expect(a.trimmed).toBeGreaterThan(0)
    expect(elapsed(a, now)).toBeLessThan(SESSION_SECONDS + 150)
    expect(a.plan.steps[a.plan.steps.length - 1]).toMatchObject({ kind: 'move', phase: 'cooldown' })
  })
  it('does not count paused time', () => {
    const a = resume(pause(start(), T0 + 10_000), T0 + 70_000)
    expect(elapsed(a, T0 + 80_000)).toBe(20)
  })
  it('uses the easier move after a short first set, and keeps it after an edit', () => {
    const d = freshData(MON)
    d.ladders.push = { ...d.ladders.push, tier: 2 }
    let a = toSet(begin(buildSession(d, MON, 'upperA'), T0))
    const i = a.idx
    a = logSet(a, 2, T0)
    const later = a.plan.steps.slice(i + 1).flatMap((s) => (s.kind === 'set' && s.slot.ladder === 'push' ? [s.slot] : []))
    expect(later.length).toBeGreaterThan(0)
    expect(later.every((s) => s.isFallback && s.ex === d_fallback(d))).toBe(true)
    expect(editLog(a, i, 3).logs[i].reps).toBe(3)
  })
  it('swaps or drops a painful move and records it', () => {
    let a = toSet(start())
    const s = a.plan.steps[a.idx]
    if (s.kind !== 'set') throw new Error('expected a set')
    a = reportPain(a, T0)
    if (!a.plan.steps.some((x) => x.kind === 'set' && x.slot.isFallback)) {
      expect(a.plan.steps.slice(a.idx).some((x) => x.kind === 'set' && x.slot.ladder === s.slot.ladder)).toBe(false)
    }
    expect(toLog(a, { seconds: 60 }).pain).toEqual([s.slot.ladder])
  })
  it('asks about tempo only when every set hit the top', () => {
    let a = toSet(start())
    const s = a.plan.steps[a.idx]
    if (s.kind !== 'set') throw new Error('expected a set')
    const max = rangeFor(s.slot.ladder, s.slot.ex)[1]
    expect(topped(logSet(a, max, T0)).map((t) => t.ladder)).toEqual([s.slot.ladder])
    a = logSet(a, max - 1, T0)
    expect(topped(a)).toEqual([])
    expect(isOver(endNow(a))).toBe(true)
  })
})
function d_fallback(d: ReturnType<typeof freshData>) {
  const s = buildSession(d, MON, 'upperA').steps.find((x) => x.kind === 'set' && x.slot.ladder === 'push')
  return s?.kind === 'set' ? s.slot.fallbackEx : undefined
}
