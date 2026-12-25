import type { Clip } from '../types'
import { ARM, BONE, LEG, TORSO, add, deg, lerp, mix, mul, norm, sub, type Pose, type V } from '../skeleton'
import { ANKLE, BACK, DOWN, FWD, PALM, SEAT, TABLE_Y, UP, arms, chair, dirs, legs, plank, post, table, to, wall } from '../helpers'

const FRAME: [number, number] = [-32, 8]
const UNDER: [number, number] = [-30, 12]
const GRIP = TABLE_Y - 0.01
/** Heels down, toes up */
const HEEL: V = [-0.25, 1, 0]
const upFace = (d: V): V => [-d[1], d[0], 0]

/** Standing, leaning back from a doorframe. Faces +x. */
function frameLean(gripY: number, top: number, bottom: number, pole: V) {
  const ankle: V = [0, ANKLE, 0], x = 0.15
  const f = plank({ ankle, hand: [x, gripY, 0], spread: 0.24, range: [85, 125], top, bottom, pole, toe: FWD, footPole: FWD, face: FWD })
  return (p: number): Pose => ({ ...f(p), ...arms((s) => to([x, gripY, s * 0.27], [pole[0], pole[1], pole[2] * s], UP)) })
}
const doorRow = frameLean(1.28, ARM - 0.01, 0.31, [-1, -0.5, 0.25])
const doorCurl = frameLean(1.38, ARM - 0.01, 0.2, [0.1, -1, 0])

/** Hanging under a table edge, face up, head towards +x. */
const hang = (ankle: V, gripX: number, spread: number, bottom: number, pole: V, range: [number, number] = [0, 45], shift = 0) => {
  const f = plank({ ankle, hand: [gripX, GRIP, 0], spread, range, bottom, footPole: UP, toe: HEEL, face: UP, mirror: true, shift: shift })
  return (p: number): Pose => {
    const q = f(p, shift * p)
    return { ...q, front: upFace(q.up), ...arms((s) => to([gripX, GRIP, -s * spread], [pole[0], pole[1], -s * pole[2]], [-0.7, 0.5, 0])) }
  }
}
const ROW: V = [-0.5, -1, 0.35]
const CURL: V = [-1, 0.3, 0]

function bentKneeHang(gripX: number, low: V, high: V, pole: V, tilt: [number, number], shift = 0) {
  return (p: number): Pose => {
    const d = deg(lerp(tilt[0], tilt[1], p))
    const sh = mix(low, high, p)
    const hip = sub(sh, mul(d, TORSO))
    return {
      hip: add(hip, [0, 0, shift * p]), up: d, front: upFace(d), head: deg(lerp(tilt[0], tilt[1], p) + 12),
      ...arms((s) => to([gripX, GRIP, -s * 0.22], [pole[0], pole[1], -s * pole[2]], [-0.7, 0.5, 0])),
      ...legs((s) => to([low[0] - TORSO - 0.44, ANKLE, -s * 0.13], [0.2, 1, 0], [-1, -0.1, 0])),
    }
  }
}

// ---- Face-down work ----
const PRONE_Y = 0.115
const prone = (chest = 8, x = 0): Pick<Pose, 'hip' | 'up' | 'front' | 'chestUp' | 'head' | 'legR' | 'legL'> => ({
  hip: [x, PRONE_Y, 0], up: deg(2), front: DOWN, chestUp: deg(chest), head: deg(chest - 6),
  ...legs((s) => to([x - LEG + 0.01, 0.09, s * 0.12], DOWN, [-1, -0.15, 0])),
})
/** Arm on the floor plane at an angle: 0 = overhead, 90 = out to the side, 180 = by the hips. */
const sweep = (angle: number, s: number, lift = 0): V => {
  const r = (angle * Math.PI) / 180
  return norm([Math.cos(r), lift, s * Math.sin(r)])
}
const PRONE_VIEW: [number, number] = [-48, 34]

const slide = (one: boolean): Clip => ({
  view: [-34, 24],
  props: (p) => [{ kind: 'towel', at: [lerp(0, 0.42, p) + 0.2, 0, 0], size: [0.75, 0.42] }],
  pose: (p) => {
    const x = lerp(0, 0.42, p)
    const hand: V = [0.51 + 0.53, PALM, 0]
    const fixed = (s: number) => to([hand[0], PALM, s * 0.24], [-0.6, 0.5, s], FWD)
    return { ...prone(6, x), armR: fixed(1), armL: one ? dirs([-1, 0, -0.22], [-1, -0.02, 0.02]) : fixed(-1) }
  },
})

/** Face up, elbows pressing the upper back off the floor. */
const elbowPress = (out: number): Clip => ({
  view: out > 60 ? [-50, 26] : [-32, 16],
  pose: (p) => {
    const chest = lerp(1, 21, p)
    const hip: V = [0, 0.11, 0]
    const shY = 0.11 + Math.sin((chest * Math.PI) / 180) * BONE.chest
    // Upper arm angled so the elbow rests on the floor whatever the shoulder height
    const dropY = -(shY - 0.045) / BONE.upper
    const flat = Math.sqrt(Math.max(0, 1 - dropY * dropY))
    const r = (out * Math.PI) / 180
    return {
      hip, up: FWD, front: UP, chestUp: deg(chest), head: deg(lerp(0, 8, p)),
      ...arms((s) => dirs([-Math.cos(r) * flat, dropY, -s * Math.sin(r) * flat], [0.05, 1, 0])),
      ...legs((s) => to([-0.5, ANKLE, -s * 0.13], UP, BACK)),
    }
  },
})

export const pull: Record<string, Clip> = {
  'doorframe-row': { view: FRAME, pose: doorRow, props: () => [post(0.18, 0.3, true), post(0.18, -0.3)] },
  'bent-knee-table-row': { view: UNDER, props: () => table(0.55), pose: bentKneeHang(0.55, [0.53, 0.2, 0], [0.5, 0.46, 0], ROW, [2, 14]) },
  'table-row': { view: UNDER, props: () => table(1.38), pose: hang([0, 0.09, 0], 1.38, 0.26, 0.3, ROW) },
  'elevated-table-row': { view: UNDER, props: () => [...table(1.36, 0.8), ...chair(0.1, -1, 0, false)], pose: hang([0, SEAT + 0.08, 0], 1.36, 0.26, 0.3, ROW, [-20, 15]) },
  'archer-table-row': { view: [-58, 14], props: () => table(1.36), pose: hang([0, 0.09, 0], 1.36, 0.46, 0.4, ROW, [0, 45], 0.12) },

  'prone-w': { view: PRONE_VIEW, pose: (p) => ({
    ...prone(9), ...arms((s) => dirs(sweep(lerp(22, 118, p), s, 0.05), sweep(lerp(8, 12, p), s, 0.02))),
  }) },
  'prone-lat-slide': slide(false),
  'one-arm-lat-slide': slide(true),
  'supine-elbow-row': elbowPress(22),
  'rear-delt-lift': elbowPress(88),

  'prone-yt': { view: PRONE_VIEW, pose: (p, t) => {
    // One rep in a Y, the next in a T
    const a = Math.floor(t * 2) % 2 ? 88 : 35
    const l = lerp(-0.22, 0.28, p)
    return { ...prone(9), ...arms((s) => dirs(sweep(a, s, l), sweep(a, s, l))) }
  } },
  'reverse-snow-angel': { view: PRONE_VIEW, pose: (p) => ({
    ...prone(10), ...arms((s) => dirs(sweep(lerp(168, 14, p), s, 0.06), sweep(lerp(172, 6, p), s, 0.03))),
  }) },
}

export const biceps: Record<string, Clip> = {
  'towel-curl': { view: [-38, 8], pose: (p) => {
    const hip: V = [0, 0.9, 0]
    const arm = (s: number) => dirs([0.12, -1, s * 0.05], deg(lerp(-62, 48, p)), deg(lerp(-50, 70, p)))
    const wristY = 0.9 + TORSO - 0.288 + Math.sin((lerp(-62, 48, p) * Math.PI) / 180) * 0.26
    return {
      hip, up: UP, front: FWD, armR: arm(1), armL: arm(-1),
      legL: to([0.02, ANKLE, -0.1], FWD, FWD),
      legR: to([0.34, wristY - 0.62, 0.1], [1, 0.6, 0], [1, 0.15, 0]),
    }
  }, props: (p) => {
    const f = deg(lerp(-62, 48, p))
    const wx = 0.034 + f[0] * 0.3, wy = 0.9 + TORSO - 0.288 + f[1] * 0.3
    const footY = 0.9 + TORSO - 0.288 + Math.sin((lerp(-62, 48, p) * Math.PI) / 180) * 0.26 - 0.62
    return [wall(-0.16), ...([1, -1] as const).map((s) => ({ kind: 'line' as const, a: [wx, wy, s * 0.2] as V, b: [0.42, footY - 0.02, 0.1 + s * 0.05] as V, width: 0.03 }))]
  } },
  'doorframe-curl': { view: [-34, 8], props: () => [post(0.18, 0.24, true)], pose: (p) => ({
    ...doorCurl(p), armR: to([0.15, 1.38, 0.24], [0.1, -1, 0.05], UP), armL: dirs([-0.1, -1, -0.15], [0.3, -1, 0]),
  }) },
  'table-curl': { view: UNDER, props: () => table(0.6), pose: bentKneeHang(0.6, [0.42, 0.24, 0], [0.48, 0.43, 0], CURL, [5, 15]) },
  'one-arm-table-curl': { view: [-46, 14], props: () => table(0.6), pose: bentKneeHang(0.6, [0.42, 0.24, 0], [0.48, 0.43, 0], CURL, [5, 15], 0.09) },
  'backpack-curl': { view: [-38, 8], props: (p) => {
    const f = deg(lerp(-75, 58, p))
    return [{ kind: 'pack', at: [0.05 + f[0] * 0.34, 0.92 + TORSO - 0.288 + f[1] * 0.34, 0] }]
  }, pose: (p) => ({
    hip: [0, 0.92, 0], up: deg(91), front: FWD,
    ...arms((s) => dirs([0.1, -1, -s * 0.1], norm([...deg(lerp(-75, 58, p)).slice(0, 2), -s * 0.12] as V))),
    ...legs((s) => to([0, ANKLE, s * 0.13], FWD, FWD)),
  }) },
}
