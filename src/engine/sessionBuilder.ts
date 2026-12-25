import { EX } from '../data/exercises'
import { LADDER, rangeFor } from '../data/ladders'
import type { LadderId } from '../data/types'
import { NIGHTS, type NightId, type SlotKey } from '../data/weeklyPlan'
import { weekday } from './dates'
import { currentEx, isDeload, isEased, maxTier, tempoFor } from './progression'
import type { AppData, PlannedSlot, SessionPlan, Settings, Step } from './types'

export const SESSION_SECONDS = 30 * 60
export const SWITCH_SECONDS = 10
const WARMUP_SECONDS = 50
const COOLDOWN_SECONDS = 40
const RECOVERY_SECONDS = 140

export const nightFor = (d: AppData, day: string): NightId => d.settings.order[weekday(day)]

export function resolveSlot(slot: SlotKey, s: Settings): LadderId {
  if (slot === 'row' || slot === 'rowUnderhand') return s.table ? 'rowTable' : 'rowFloor'
  if (slot === 'biceps') return s.backpack ? 'bicepsPack' : 'biceps'
  return slot
}

export function planSlot(d: AppData, slot: SlotKey, eased: boolean): PlannedSlot {
  const ladder = resolveSlot(slot, d.settings)
  const st = d.ladders[ladder]
  const tier = Math.min(st.tier, maxTier(ladder, d.settings))
  const ex = currentEx(ladder, st, d.settings)
  const [min, max] = rangeFor(ladder, ex)
  const target = Math.max(min, Math.min(max, eased ? Math.round(st.target * 0.8) : st.target))
  return { slot, ladder, ex, target, min, max, tempoStep: st.tempoStep, fallbackEx: tier > 0 ? LADDER[ladder].tiers[tier - 1] : undefined }
}

/** Seconds one set takes, including changing sides. */
export function setSeconds(p: Pick<PlannedSlot, 'ex' | 'target' | 'tempoStep'>): number {
  const e = EX[p.ex]
  const t = tempoFor(p.ex, p.tempoStep)
  // Half a second of slack a rep would double-count the reset already in the tempo.
  const one = e.mode === 'hold' ? p.target : p.target * (t[0] + t[1] + t[2] + t[3])
  return Math.round(e.perSide ? one * 2 + 5 : one)
}

export function stepSeconds(s: Step): number {
  return s.kind === 'set' ? setSeconds(s.slot) : s.seconds
}
export const totalSeconds = (steps: Step[]) => steps.reduce((n, s) => n + stepSeconds(s), 0)

export function buildSession(d: AppData, day: string, nightId: NightId = nightFor(d, day)): SessionPlan {
  const night = NIGHTS[nightId]
  const deload = isDeload(d, day)
  const eased = isEased(d, day)
  const move = (phase: 'warmup' | 'cooldown', seconds: number) => (ex: string): Step => ({ kind: 'move', phase, ex, seconds })

  if (night.kind === 'recovery') {
    const steps = night.warmup.map(move('cooldown', RECOVERY_SECONDS))
    return { day, night: nightId, steps, estSeconds: totalSeconds(steps), deload: false, eased: false }
  }

  const rounds = night.blocks.map((b) => (deload ? Math.max(1, Math.round(b.rounds * 0.6)) : b.rounds))
  let rest = night.rest

  const assemble = (): Step[] => {
    const steps: Step[] = night.warmup.map(move('warmup', WARMUP_SECONDS))
    night.blocks.forEach((b, block) => {
      const a = planSlot(d, b.a, eased)
      const c = planSlot(d, b.b, eased)
      for (let round = 1; round <= rounds[block]; round++) {
        const at = { block, round }
        steps.push({ kind: 'set', ...at, rounds: rounds[block], slot: a })
        steps.push({ kind: 'rest', ...at, seconds: SWITCH_SECONDS, long: false })
        steps.push({ kind: 'set', ...at, rounds: rounds[block], slot: c })
        const last = rounds.slice(block + 1).every((r) => r === 0) && round === rounds[block]
        steps.push({ kind: 'rest', ...at, seconds: last ? 20 : rest, long: true })
      }
    })
    return steps.concat(night.cooldown.map(move('cooldown', COOLDOWN_SECONDS)))
  }

  let steps = assemble()
  // Fit 30 minutes: shorten rest to 60s first, then drop rounds from the last superset backwards.
  if (totalSeconds(steps) > SESSION_SECONDS && rest > 60) {
    rest = Math.max(60, rest - Math.ceil((totalSeconds(steps) - SESSION_SECONDS) / Math.max(1, rounds.reduce((x, y) => x + y, 0) - 1)))
    steps = assemble()
  }
  for (const [block, floor] of [[2, 1], [0, 2], [1, 1], [2, 0], [0, 1]]) {
    while (totalSeconds(steps) > SESSION_SECONDS && rounds[block] > floor) {
      rounds[block]--
      steps = assemble()
    }
  }
  return { day, night: nightId, steps, estSeconds: totalSeconds(steps), deload, eased }
}

/**
 * Running late: removes rounds that have not started, last ones first, until the rest fits.
 * Never touches the round in progress or the cooldown.
 */
export function trimToFit(steps: Step[], idx: number, secondsLeft: number): { steps: Step[]; removed: number } {
  let out = steps
  let removed = 0
  const cur = steps[idx]
  const isCurrent = (s: Step) => 'block' in s && 'block' in cur && s.block === cur.block && s.round === cur.round
  while (totalSeconds(out.slice(idx)) > secondsLeft + 30) {
    const last = [...out].reverse().find((s): s is Extract<Step, { kind: 'set' }> => s.kind === 'set')
    if (!last || out.indexOf(last) <= idx || isCurrent(last)) break
    out = out.filter((s, i) => i <= idx || !('block' in s && s.block === last.block && s.round === last.round))
      .map((s) => (s.kind === 'set' && s.block === last.block ? { ...s, rounds: last.round - 1 } : s))
    removed++
  }
  return { steps: out, removed }
}
