import type { Clip } from '../types'
import { ARM, BONE, LEG, TORSO, add, deg, lerp, mix, mul, sub, type V } from '../skeleton'
import { ANKLE, DOWN, FWD, PALM, SEAT, arms, chair, legs, plank, step, to, wall } from '../helpers'

const TOES: V = [0, 0.15, 0]
const floorHand: V = [1.27, PALM, 0]
const VIEW: [number, number] = [-28, 14]

const std = plank({ ankle: TOES, hand: floorHand })
const diamond = plank({ ankle: TOES, hand: [1.24, PALM, 0], spread: 0.045, pole: [-1, 0.2, 0.35], bottom: 0.27, fingers: FWD })
const incline = plank({ ankle: TOES, hand: [1.16, SEAT + PALM, 0], range: [15, 60] })
const planche = plank({ ankle: TOES, hand: [1.09, PALM, 0], spread: 0.23, pole: [-1, 0.2, 0.3], fingers: [0.3, 0, 1], bottom: 0.33 })
const highPlanche = plank({ ankle: [0, SEAT + 0.13, 0], hand: [1.1, PALM, 0], spread: 0.23, pole: [-1, 0.2, 0.3], range: [-20, 20], fingers: [0.3, 0, 1], bottom: 0.33 })
const oneArm = plank({ ankle: TOES, hand: [1.14, SEAT + PALM, 0], spread: 0.1, range: [15, 60], feet: 0.26, bottom: 0.3 })

const archer = plank({ ankle: TOES, hand: [1.25, PALM, 0], spread: 0.48, top: 0.51, bottom: 0.4, feet: 0.2, shift: 0.1, pole: [-1, 0.5, 0.3], fingers: [0.6, 0, 1] })

/** Pike: the hips stay high while the shoulders travel down and forward. */
function pike(ankleY: number, ankleX: number, handX: number, top: { hip: V; torso: number }, low: { hip: V; torso: number }) {
  return (p: number) => {
    const hip = mix(top.hip, low.hip, p)
    const d = deg(lerp(top.torso, low.torso, p))
    return {
      hip, up: d, front: [d[1], -d[0], 0] as V, head: deg(lerp(top.torso, low.torso, p) + 8),
      ...arms((s) => to([handX, PALM, s * 0.23], [-1, 0.2, s * 0.6], FWD)),
      ...legs((s) => to([ankleX, ankleY, s * BONE.hip], [1, 0.3, 0], [0.3, -1, 0])),
    }
  }
}
const handstand = (p: number) => {
  const shoulderY = lerp(PALM + ARM - 0.015, 0.335, p)
  const hipY = shoulderY + TORSO
  return {
    hip: [0, hipY, 0] as V, up: DOWN, front: FWD, head: [0.35, -1, 0] as V,
    ...arms((s) => to([0.03, PALM, -s * 0.25], [-0.6, 0, -s], FWD)),
    ...legs((s) => to([-0.12, hipY + Math.sqrt((LEG - 0.004) ** 2 - 0.0144), -s * BONE.hip], FWD, [0.3, 1, 0])),
  }
}

export const push: Record<string, Clip> = {
  'incline-pushup': { view: VIEW, pose: incline, props: () => chair(1.06, 1, 0, false) },
  pushup: { view: VIEW, pose: std },
  'diamond-pushup': { view: [-38, 20], pose: (p) => {
    const q = diamond(p)
    return { ...q, ...arms((s) => to([1.24, PALM, s * 0.05], [-1, 0.2, s * 0.45], [0.8, 0, -s * 0.6])) }
  } },
  'archer-pushup': { view: [-62, 24], pose: (p) => archer(p, 0.17 * p) },
  'pseudo-planche-pushup': { view: VIEW, pose: (p) => {
    const q = planche(p)
    return { ...q, ...arms((s) => to([1.09, PALM, s * 0.23], [-1, 0.2, s * 0.4], [0.3, 0, s])) }
  } },
  'elevated-planche-pushup': { view: VIEW, props: () => chair(0.16, -1, 0, false), pose: (p) => {
    const q = highPlanche(p)
    return { ...q, ...arms((s) => to([1.1, PALM, s * 0.23], [-1, 0.2, s * 0.4], [0.3, 0, s])) }
  } },
  'one-arm-incline-pushup': { view: VIEW, props: () => chair(1.04, 1, 0, false), pose: (p) => {
    const q = oneArm(p)
    const hip = q.hip
    return { ...q, armL: to(add(hip, add(mul(q.up, 0.27), [-q.front[0] * 0.15, -q.front[1] * 0.15, -0.06])), [-0.2, 0.8, -1]) }
  } },
  'scap-pushup': { view: VIEW, pose: (p) => {
    // Arms stay straight, so the shoulder joints stay put while the ribcage rises and sinks
    const q = std(0)
    const a = (Math.atan2(q.up[1], q.up[0]) * 180) / Math.PI
    const c = deg(a + lerp(7, -10, p))
    return { ...q, chestUp: c, shrug: mul(sub(q.up, c), BONE.chest), head: deg(a + lerp(2, -6, p)) }
  } },
  'pike-pushup': { view: VIEW, pose: pike(0.13, 0, 1.02, { hip: [0.39, 0.873, 0], torso: -53 }, { hip: [0.54, 0.78, 0], torso: -68 }) },
  'elevated-pike-pushup': { view: VIEW, props: () => chair(0.1, -1, 0, false),
    pose: pike(SEAT + 0.13, 0, 0.92, { hip: [0.66, 1.06, 0], torso: -76 }, { hip: [0.77, 0.83, 0], torso: -87 }) },
  'hip-height-pike': { view: VIEW, props: () => [{ kind: 'box', min: [-0.5, 0, -0.3], max: [0.1, 0.9, 0.3] }],
    pose: pike(1.03, 0, 0.88, { hip: [0.83, 1.1, 0], torso: -87 }, { hip: [0.8, 0.85, 0], torso: -86 }) },
  'wall-handstand-negative': { view: [-35, 8], props: () => [wall(-0.24)], pose: handstand },
  'wall-handstand-pushup': { view: [-35, 8], props: () => [wall(-0.24)], pose: handstand },
}

// Triceps: the elbows fold towards the floor and the body stays straight
const TRI: V = [-0.25, -1, 0]
const wallTri = plank({ ankle: [0, ANKLE, 0], hand: [0.72, 1.5, 0], spread: 0.15, range: [55, 89], pole: TRI, bottom: 0.24, fingers: [0.2, 1, 0], toe: FWD })
const chairTri = plank({ ankle: TOES, hand: [1.36, SEAT + PALM, 0], spread: 0.15, range: [8, 60], pole: TRI, bottom: 0.27 })
const floorTri = plank({ ankle: TOES, hand: [1.5, PALM, 0], spread: 0.16, pole: TRI, bottom: 0.36 })

export const triceps: Record<string, Clip> = {
  'wall-triceps': { view: VIEW, props: () => [wall(0.77)], pose: wallTri },
  'chair-triceps': { view: VIEW, props: () => chair(1.28, 1, 0, false), pose: (p) => ({ ...chairTri(p), head: deg(lerp(30, 5, p)) }) },
  'kneeling-triceps': { view: VIEW, pose: (p) => {
    const knee: V = [0, 0.06, 0]
    const L = BONE.thigh + TORSO
    // Shoulder height falls from straight arms to forearms on the floor
    const a = lerp(28.5, 13.5, p)
    const d = deg(a)
    const hx = L * Math.cos((28.5 * Math.PI) / 180) + 0.23
    return {
      hip: add(knee, mul(d, BONE.thigh)), up: d, front: [d[1], -d[0], 0],
      ...arms((s) => to([hx, PALM, s * 0.16], TRI, FWD)),
      ...legs((s) => to([-0.4, 0.17, s * BONE.hip], [1, -1, 0], [-0.5, 0.6, 0])),
    }
  } },
  'floor-triceps': { view: VIEW, pose: floorTri },
}

export const calves: Record<string, Clip> = (() => {
  const H = 0.12
  const make = (one: boolean, range = 1): Clip => ({
    view: [-30, 8],
    props: () => [step(0.08, 0.42, H), wall(0.62)],
    pose: (p) => {
      // The ball of the foot is fixed on the step and the heel travels
      const ball: V = [0.15, H + 0.015, 0]
      const heel = lerp(H + 0.17, H - 0.03, p * range)
      const rise = heel - (H + 0.015)
      const back = Math.sqrt(Math.max(0.001, 0.16 ** 2 - rise ** 2))
      const ankle: V = [ball[0] - back + 0.02, heel, 0]
      const hip: V = [ankle[0] + 0.02, ankle[1] + LEG - 0.003, 0]
      const toe: V = [ball[0] - ankle[0], ball[1] - ankle[1], 0]
      return {
        hip, up: deg(88), front: FWD,
        armR: to([0.57, hip[1] + 0.42, 0.2], [-0.3, -1, 0.3], [0, 1, 0]),
        armL: to([0.57, hip[1] + 0.42, -0.2], [-0.3, -1, -0.3], [0, 1, 0]),
        legR: to([ankle[0], ankle[1], BONE.hip], FWD, toe),
        legL: one ? to([ankle[0] - 0.22, ankle[1] + 0.22, -BONE.hip], FWD, [0.2, -1, 0]) : to([ankle[0], ankle[1], -BONE.hip], FWD, toe),
      }
    },
  })
  return { 'calf-raise': make(false), 'one-leg-calf-raise': make(true), 'paused-calf-raise': make(true) }
})()
