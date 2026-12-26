import { describe, expect, it } from 'vitest'
import { EX, EXERCISES } from '../src/data/exercises'
import { LADDERS, LADDER, rangeFor } from '../src/data/ladders'
import { MILESTONES } from '../src/data/milestones'
import { NIGHTS, type NightId } from '../src/data/weeklyPlan'
import { addMeasurement, series, totalChange, weeklyAverage } from '../src/engine/body'
import { addDays, trainingDay, weekday } from '../src/engine/dates'
import { finishSession, freshLadder, isDeload, isScheduledDeload, maxTier, placeFromTest, progressLadder, tempoFor } from '../src/engine/progression'
import { SESSION_SECONDS, buildSession, stepSeconds, totalSeconds, trimToFit } from '../src/engine/sessionBuilder'
import { monthStats, streak } from '../src/engine/stats'
import type { AppData, LadderState, SetLog } from '../src/engine/types'
import { backupText, readBackup } from '../src/storage/backup'
import { freshData } from '../src/storage/store'

const START = '2026-12-28' // a Monday
const settings = freshData(START).settings
const run = (st: LadderState, reps: number[], o: Partial<Parameters<typeof progressLadder>[3]> = {}) =>
  progressLadder('push', st, reps.map((r): SetLog => ({ ladder: 'push', ex: LADDER.push.tiers[st.tier], reps: r })),
    { day: START, clean: true, pain: false, settings, ...o })

describe('data', () => {
  it('has every ladder move, with cues, and every move is used', () => {
    const used = new Set([...LADDERS.flatMap((l) => l.tiers), ...Object.values(NIGHTS).flatMap((n) => [...n.warmup, ...n.cooldown])])
    for (const id of used) expect(EX[id], id).toBeTruthy()
    expect(EXERCISES.map((e) => e.id).filter((id) => !used.has(id))).toEqual([])
    for (const e of EXERCISES) expect(e.cues.length).toBe(3)
  })
  it('hits the planned weekly sets', () => {
    const n: Record<string, number> = {}
    for (const night of Object.values(NIGHTS)) for (const b of night.blocks) for (const s of [b.a, b.b]) n[s] = (n[s] ?? 0) + b.rounds
    expect(n.push).toBe(6); expect(n.row + n.rowUnderhand).toBe(6); expect(n.biceps).toBe(9); expect(n.triceps).toBe(2)
    expect(n.frontCore + n.sideCore + n.legRaise).toBe(14)
  })
})

describe('milestones', () => {
  it('has none reached on day one, with or without a table', () => {
    const d = freshData(START)
    for (const table of [true, false]) expect(MILESTONES.filter((m) => m.done({ ...d, settings: { ...d.settings, table } })).map((m) => m.name)).toEqual([])
  })
})

describe('progression', () => {
  const st = { ...freshLadder('push', 1), target: 8 }
  it('adds a rep when every set hits the target', () => {
    expect(run(st, [8, 8, 8]).next.target).toBe(9)
    expect(run(st, [8, 8, 7]).next.target).toBe(8)
    expect(run(st, [8, 8, 8], { effort: 'easy' }).next.target).toBe(10)
    expect(run(st, [11, 11, 10]).next.target).toBe(11)
  })
  it('levels up only after two clean top sessions in a row', () => {
    const one = run({ ...st, target: 12 }, [12, 12, 12]).next
    expect(one.tier).toBe(1)
    const two = run(one, [12, 12, 12])
    expect(two.next.tier).toBe(2); expect(two.next.target).toBe(6); expect(two.change?.kind).toBe('up')
    expect(run(one, [12, 12, 11]).next.topStreak).toBe(0)
    expect(run(one, [12, 12, 12], { clean: false }).next.tier).toBe(1)
    expect(run(one, [12]).next.tier).toBe(2)
  })
  it('steps back after two sessions below the minimum', () => {
    const a = run(st, [7, 5, 4]).next
    expect(a.tier).toBe(1)
    expect(run(a, [5, 5, 4]).next.tier).toBe(0)
  })
  it('makes the tempo harder after four stalled sessions', () => {
    let s: LadderState = { ...st, target: 10 }
    for (let i = 0; i < 4; i++) s = run(s, [9, 8, 8]).next
    expect(s.tempoStep).toBe(1); expect(s.tier).toBe(1)
    expect(tempoFor('pushup', 1)[0]).toBe(4); expect(tempoFor('table-row', 1)[2]).toBe(4); expect(tempoFor('pushup', 2)[1]).toBe(2)
  })
  it('pain drops a tier and blocks level-ups for a week', () => {
    const p = run(st, [8], { pain: true }).next
    expect(p.tier).toBe(0)
    const top = { ...p, target: 12, topStreak: 1 }
    expect(run(top, [12, 12, 12]).next.tier).toBe(0)
    expect(run(top, [12, 12, 12], { day: addDays(START, 8) }).next.tier).toBe(1)
  })
  it('ignores fallback sets and will not level up on them', () => {
    const sets: SetLog[] = [{ ladder: 'push', ex: 'pushup', reps: 5 }, { ladder: 'push', ex: 'incline-pushup', reps: 12, fallback: true }]
    expect(progressLadder('push', st, sets, { day: START, clean: true, pain: false, settings }).next.lowStreak).toBe(1)
  })
  it('respects the handstand and table switches', () => {
    expect(maxTier('shoulders', settings)).toBe(2)
    expect(maxTier('biceps', { ...settings, table: false })).toBe(1)
  })
  it('places from the first test', () => {
    expect(placeFromTest('push', 1, 3, settings).tier).toBe(0)
    expect(placeFromTest('push', 1, 12, settings)).toMatchObject({ tier: 1, target: 8 })
    expect(placeFromTest('push', 1, 25, settings).tier).toBe(2)
  })
})

describe('dates', () => {
  it('counts after-midnight sessions for the evening before', () => {
    expect(trainingDay(new Date(2027, 0, 5, 22, 0))).toBe('2027-01-05')
    expect(trainingDay(new Date(2027, 0, 6, 0, 20))).toBe('2027-01-05')
    expect(trainingDay(new Date(2027, 0, 6, 4, 0))).toBe('2027-01-06')
    expect(trainingDay(new Date(2028, 0, 1, 1, 0))).toBe('2027-12-31')
  })
  it('survives clock changes', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29'); expect(weekday('2027-10-31')).toBe(6)
  })
})

describe('sessions', () => {
  it('fits 15 minutes for every night at every tier, target and tempo', () => {
    const report: Record<string, string> = {}
    for (const table of [true, false]) for (const night of Object.keys(NIGHTS) as NightId[]) for (let tier = 0; tier < 7; tier++) for (const top of [false, true]) for (const tempoStep of [0, 2] as const) {
      const d = freshData(addDays(START, -7))
      d.settings.table = table; d.settings.handstands = true
      for (const l of LADDERS) {
        const t = Math.min(tier, l.tiers.length - 1)
        const r = rangeFor(l.id, l.tiers[t])
        d.ladders[l.id] = { ...freshLadder(l.id, t), target: top ? r[1] : r[0], tempoStep }
      }
      const p = buildSession(d, START, night)
      const sets = p.steps.filter((s) => s.kind === 'set').length
      // Only the very slowest combination may run a few seconds over
      expect(p.estSeconds, `${night} ${tier}`).toBeLessThanOrEqual(SESSION_SECONDS + (tempoStep && top ? 30 : 0))
      if (NIGHTS[night].kind === 'strength') expect(sets).toBeGreaterThanOrEqual(4)
      if (table && !tempoStep) report[`${night} t${tier} ${top ? 'top' : 'min'}`] = `${(p.estSeconds / 60).toFixed(1)}min ${sets}sets`
    }
    if (process.env.SHOW) console.log(JSON.stringify(report))
  })
  it('always leaves time to change position, and keeps the first week lighter', () => {
    const past = freshData(addDays(START, -7))
    for (const night of Object.keys(NIGHTS) as NightId[]) {
      const { steps } = buildSession(past, START, night)
      steps.forEach((s, i) => { if (i && s.kind !== 'rest') expect(steps[i - 1].kind, `${night} ${i}`).toBe('rest') })
      for (const [i, s] of steps.entries()) if (s.kind === 'set') expect(stepSeconds(steps[i - 1])).toBeGreaterThanOrEqual(20)
    }
    const sets = (d: AppData) => buildSession(d, START, 'upperA').steps.filter((s) => s.kind === 'set').length
    expect(sets(freshData(START))).toBeLessThan(sets(past))
  })
  it('repeats the target after an all-out session', () => {
    expect(run({ ...freshLadder('push', 1), target: 8 }, [8, 8], { effort: 'max' }).next.target).toBe(8)
  })
  it('trims unstarted rounds when running late, keeps the cooldown', () => {
    const p = buildSession(freshData(addDays(START, -7)), START)
    const r = trimToFit(p.steps, 6, 300)
    expect(r.removed).toBeGreaterThan(0)
    expect(totalSeconds(r.steps.slice(6))).toBeLessThanOrEqual(330)
    expect(r.steps.filter((s) => s.kind === 'move' && s.phase === 'cooldown').length).toBe(2)
    expect(r.steps.slice(0, 7)).toEqual(p.steps.slice(0, 7).map((s, i) => (s.kind === 'set' ? r.steps[i] : s)))
    expect(trimToFit(p.steps, 0, 1800).removed).toBe(0)
  })
  it('deloads every seventh week and eases back after time off', () => {
    expect(isScheduledDeload(START, addDays(START, 41))).toBe(false)
    expect(isScheduledDeload(START, addDays(START, 42))).toBe(true)
    const d = freshData(START)
    const sets = (x: AppData, day: string) => buildSession(x, day).steps.filter((s) => s.kind === 'set').length
    expect(sets(d, addDays(START, 42))).toBeLessThan(sets(d, addDays(START, 7)) * 0.7)
    d.ladders.push.target = 10
    d.sessions = [{ day: START, night: 'upperA', startedAt: 0, seconds: 1, sets: [], plannedSets: 0, changes: [] }]
    const p = buildSession(d, addDays(START, 14))
    expect(p.eased).toBe(true)
    expect(p.steps.find((s) => s.kind === 'set' && s.slot.ladder === 'push')).toMatchObject({ slot: { target: 8 } })
  })
})

describe('body tracking', () => {
  it('flags arm readings after training and leaves them off the trend', () => {
    let d = freshData(START)
    const at = new Date(2026, 11, 28, 22, 0).getTime()
    d.sessions = [{ day: START, night: 'upperA', startedAt: at, seconds: 1800, sets: [{ ladder: 'push', ex: 'pushup', reps: 8 }], plannedSets: 1, changes: [] }]
    d = addMeasurement(d, { kind: 'bicepR', value: 33, at: at + 1900_000, day: START })
    d = addMeasurement(d, { kind: 'weight', value: 63, at: at + 1900_000, day: START })
    d = addMeasurement(d, { kind: 'bicepR', value: 32, at: at + 20 * 3600_000, day: addDays(START, 1) })
    expect(d.measurements.find((m) => m.value === 33)?.pumped).toBe(true)
    expect(series(d, 'bicepR')).toEqual([{ day: addDays(START, 1), value: 32 }])
    expect(series(d, 'weight').length).toBe(1)
  })
  it('averages over seven days and compares with the first week', () => {
    const pts = Array.from({ length: 28 }, (_, i) => ({ day: addDays(START, i), value: 60 + (i % 2) + (i >= 14 ? 1 : 0) }))
    expect(weeklyAverage(pts)[27].value).toBeCloseTo(61.571, 2)
    expect(totalChange(pts, true)!).toBeCloseTo(1.14, 1)
    expect(totalChange(pts.slice(0, 1), true)).toBeNull()
  })
})

describe('backup', () => {
  it('round-trips and rejects other files', () => {
    const d = { ...freshData(START), onboarded: true }
    d.ladders.push.tier = 3
    expect(readBackup(backupText(d))).toMatchObject({ ladders: d.ladders, onboarded: true, settings: d.settings })
    expect(() => readBackup('{"a":1}')).toThrow(); expect(() => readBackup('nope')).toThrow()
    expect(() => readBackup(backupText({ ...d, version: 9 as 1 }))).toThrow(/newer/)
  })
})

describe('a simulated year', () => {
  it('climbs steadily to 31 December 2027 without breaking', () => {
    let d: AppData = { ...freshData(START), onboarded: true }
    let day = START, i = 0, deloads = 0
    // Seeded so the run is repeatable
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    while (day <= '2027-12-31') {
      if (rnd() > 0.12) {
        const p = buildSession(d, day)
        expect(p.estSeconds).toBeLessThanOrEqual(SESSION_SECONDS + 30)
        if (isDeload(d, day)) deloads++
        const sets = p.steps.flatMap((s): SetLog[] => (s.kind === 'set'
          ? [{ ladder: s.slot.ladder, ex: s.slot.ex, reps: Math.max(1, s.slot.target - (rnd() < 0.12 + 0.05 * d.ladders[s.slot.ladder].tier ? 1 : 0)) }] : []))
        d = finishSession(d, { day, night: p.night, startedAt: i, seconds: 1700, sets, plannedSets: sets.length, deload: p.deload, eased: p.eased, effort: 'good' })
        for (const l of LADDERS) {
          const s = d.ladders[l.id], r = rangeFor(l.id, l.tiers[s.tier])
          expect(s.target).toBeGreaterThanOrEqual(r[0]); expect(s.target).toBeLessThanOrEqual(r[1])
        }
      }
      day = addDays(day, 1); i++
    }
    if (process.env.SHOW) console.log(deloads, d.sessions.length, Object.entries(d.ladders).map(([k, v]) => `${k}:${v.tier}/${v.target}/${v.tempoStep}`).join(' '))
    expect(d.ladders.push.tier).toBeGreaterThanOrEqual(3)
    for (const l of ['biceps', 'frontCore', 'legRaise', 'triceps'] as const) expect(d.ladders[l].tier, l).toBeGreaterThanOrEqual(1)
    expect(MILESTONES.filter((m) => m.done(d)).length).toBeGreaterThan(8)
    expect(monthStats(d, '2027-12-31').pct).toBeGreaterThan(0.6)
    expect(streak(d, '2027-12-31')).toBeGreaterThanOrEqual(0)
    expect(JSON.stringify(d).length).toBeLessThan(2_000_000)
  })
})
