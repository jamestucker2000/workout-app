import { ARM, BONE, LEG, TORSO, add, deg, lerp, mul, norm, sub, len, type Limb, type Pose, type V } from './skeleton'
import type { Prop } from './types'

export const UP: V = [0, 1, 0], DOWN: V = [0, -1, 0], FWD: V = [1, 0, 0], BACK: V = [-1, 0, 0]
export const ANKLE = 0.08
/** Wrist height with the palm flat on a surface */
export const PALM = 0.045

export const both = (f: (side: 1 | -1) => Limb) => ({ R: f(1), L: f(-1) })
export const arms = (f: (side: 1 | -1) => Limb): Pick<Pose, 'armR' | 'armL'> => ({ armR: f(1), armL: f(-1) })
export const legs = (f: (side: 1 | -1) => Limb): Pick<Pose, 'legR' | 'legL'> => ({ legR: f(1), legL: f(-1) })
export const to = (v: V, pole: V, end?: V): Limb => ({ to: v, pole, end })
export const dirs = (a: V, b: V, end?: V): Limb => ({ a, b, end })

/** Seat height of the chair in every scene */
export const SEAT = 0.44
/** Chair with its seat edge at x, seat running in direction `dir`, and the backrest at the far side. */
export const chair = (x: number, dir: 1 | -1, z = 0, back = true, high = 0.42): Prop[] => {
  const d = 0.42, w = 0.23
  const x0 = Math.min(x, x + d * dir), x1 = Math.max(x, x + d * dir)
  const far = dir === 1 ? x1 : x0
  const leg = (lx: number, lz: number): Prop => ({ kind: 'line', a: [lx, 0, lz], b: [lx, SEAT - 0.03, lz], width: 0.035 })
  return [
    leg(x0 + 0.03, z - w + 0.03), leg(x1 - 0.03, z - w + 0.03), leg(x0 + 0.03, z + w - 0.03), leg(x1 - 0.03, z + w - 0.03),
    { kind: 'box', min: [x0, SEAT - 0.05, z - w], max: [x1, SEAT, z + w] },
    ...(back ? [{ kind: 'box', min: [far - 0.02, SEAT, z - w], max: [far + 0.02, SEAT + high, z + w] } as Prop] : []),
  ]
}
export const TABLE_Y = 0.74
/** Table whose near edge is at x and which runs away from the head. */
export const table = (x: number, length = 1.15): Prop[] => {
  const w = 0.62
  const leg = (lx: number, lz: number): Prop => ({ kind: 'line', a: [lx, 0, lz], b: [lx, TABLE_Y - 0.03, lz], width: 0.05 })
  return [
    leg(x - 0.06, -w + 0.05), leg(x - length + 0.06, -w + 0.05), leg(x - 0.06, w - 0.05), leg(x - length + 0.06, w - 0.05),
    { kind: 'box', min: [x - length, TABLE_Y - 0.03, -w], max: [x, TABLE_Y + 0.015, w], ghost: true },
  ]
}
export const wall = (x: number, h = 2.05, w = 0.7): Prop => ({ kind: 'box', min: [Math.min(x, x + Math.sign(x || 1) * 0.05), 0, -w], max: [Math.max(x, x + Math.sign(x || 1) * 0.05), h, w], ghost: true })
export const step = (x0: number, x1: number, h = 0.12): Prop => ({ kind: 'box', min: [x0, 0, -0.3], max: [x1, h, 0.3] })
export const post = (x: number, z: number, ghost = false): Prop => ({ kind: 'box', ghost, min: [x - 0.03, 0, z - 0.035], max: [x + 0.03, 2.05, z + 0.035] })

/**
 * A straight body pivoting at the ankles. Finds the lean that puts the shoulders
 * `reach` metres from the hands, so the arms are straight or bent exactly as asked.
 */
export function lean(ankle: V, grip: V, spread: number, reach: number, lo: number, hi: number, leg = LEG): number {
  const L = leg + TORSO
  const gap = (a: number) => len(sub([grip[0], grip[1], spread], add(ankle, add(mul(deg(a), L), [0, 0, BONE.shoulder])))) - reach
  // Walk from `hi` towards `lo` and take the first match, because the distance can match twice
  let best = hi, bestGap = Infinity, prev = gap(hi)
  for (let i = 0; i <= 800; i++) {
    const a = hi + ((lo - hi) * i) / 800
    const g = gap(a)
    if (Math.abs(g) < bestGap) { bestGap = Math.abs(g); best = a }
    if (g * prev <= 0 && i) return best
    prev = g
  }
  return best
}

export interface PlankOpts {
  ankle: V; hand: V; spread?: number; pole?: V; top?: number; bottom?: number
  range?: [number, number]; feet?: number; fingers?: V; toe?: V; footPole?: V; face?: V
  /** face-up bodies have left and right swapped in z */
  mirror?: boolean
  /** furthest sideways shift, so the legs can still reach */
  shift?: number
}
/** Any straight-body press or pull: push-ups, rows, leaning extensions. */
export function plank(o: PlankOpts) {
  const spread = o.spread ?? 0.24
  const [lo, hi] = o.range ?? [1, 60]
  const feet = o.feet ?? BONE.hip
  const m = o.mirror ? -1 : 1
  // Feet set wide use up some leg length
  const leg = Math.sqrt(LEG ** 2 - (feet - BONE.hip + (o.shift ?? 0) * 0.6) ** 2) - 0.002
  // Rows meet the hands from below, presses from above
  const [from, till] = o.mirror ? [hi, lo] : [lo, hi]
  const a0 = lean(o.ankle, o.hand, spread, o.top ?? ARM - 0.01, from, till, leg)
  const a1 = lean(o.ankle, o.hand, spread, o.bottom ?? 0.29, from, till, leg)
  return (p: number, shift = 0): Pose => {
    const d = deg(lerp(a0, a1, p))
    const face: V = o.face ?? [d[1], -d[0], 0]
    const hip = add(o.ankle, mul(d, leg))
    return {
      hip: [hip[0], hip[1], shift * 0.6], up: d, front: face,
      shrug: [0, 0, shift * 0.4],
      ...arms((s) => to([o.hand[0], o.hand[1], o.hand[2] + m * s * spread], o.pole ?? [-1, 0.1, m * s * 0.7], o.fingers ?? FWD)),
      ...legs((s) => to([o.ankle[0], o.ankle[1], m * s * feet], o.footPole ?? face, o.toe ?? [0.25, -1, 0])),
    }
  }
}
export const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
export { deg, lerp, norm }
