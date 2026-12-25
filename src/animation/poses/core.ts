import type { Clip } from '../types'
import { BONE, LEG, TORSO, add, deg, lerp, mul, sub, type Pose, type V } from '../skeleton'
import { DOWN, FWD, PALM, UP, arms, dirs, legs, to } from '../helpers'

const SUPINE: [number, number] = [-30, 14]
const FLOOR = 0.11
const handsDown = arms((s) => dirs([-1, -0.13, -s * 0.3], [-1, -0.03, -s * 0.1]))

/** Side plank on the left elbow, facing the viewer. The elbow and feet stay planted while the hips move. */
const ELBOW: V = [0.52, 0.04, 0]
const FOOT: V = [-0.8, 0.06, 0]
const side = (hipY: number, topLeg: number): Pose => {
  const L = LEG - 0.03
  let shY = 0.515, hipX = 0, a = 0
  // The shoulder sits above the elbow by an amount that depends on how far it leans, so settle it in a few passes
  for (let i = 0; i < 6; i++) {
    a = Math.asin(Math.max(-1, Math.min(1, (shY - hipY) / TORSO)))
    hipX = FOOT[0] + Math.sqrt(L * L - (hipY - BONE.hip * Math.cos(a) - FOOT[1]) ** 2) - BONE.hip * Math.sin(a)
    const lowX = hipX + TORSO * Math.cos(a) + BONE.shoulder * Math.sin(a)
    shY = ELBOW[1] + Math.sqrt(Math.max(0.01, BONE.upper ** 2 - (lowX - ELBOW[0]) ** 2)) + BONE.shoulder * Math.cos(a)
  }
  const d: V = [Math.cos(a), Math.sin(a), 0]
  const hip: V = [hipX, hipY, 0]
  const foot = FOOT
  const low: V = [hipX + TORSO * d[0] + BONE.shoulder * d[1], hipY + TORSO * d[1] - BONE.shoulder * d[0], 0]
  const t = deg(180 - topLeg)
  return {
    hip, up: d, front: [0, 0, 1], head: d,
    armL: dirs(sub(ELBOW, low), [0.25, 0, 1]),
    armR: to(add(hip, [0.06, 0.13, 0.06]), [0.7, 0.6, 0.3], [-0.8, -0.3, 0.3]),
    legL: to(foot, [0, 0, 1], [-0.15, 0, 1]),
    legR: topLeg ? dirs(t, t, [-0.15, 0, 1]) : to([foot[0] + 0.02, 0.16, 0], [0, 0, 1], [-0.15, 0, 1]),
  }
}

export const core: Record<string, Clip> = {
  'dead-bug': { view: SUPINE, pose: (p, t) => {
    // Alternates sides every rep
    const flip = Math.floor(t * 2) % 2 === 1
    const legOut = (q: number) => dirs(deg(lerp(92, 168, q)), deg(lerp(180, 176, q)), deg(lerp(110, 100, q)))
    const armUp = (q: number) => { const d = deg(lerp(90, 14, q)); return dirs(d, d) }
    return {
      hip: [0, FLOOR, 0], up: FWD, front: UP, head: deg(4),
      legL: legOut(flip ? 0 : p), legR: legOut(flip ? p : 0), armR: armUp(flip ? 0 : p), armL: armUp(flip ? p : 0),
    }
  } },
  'hollow-hold': { view: SUPINE, pose: (p) => {
    const l = deg(180 - lerp(15, 17, p))
    const a = deg(lerp(30, 32, p))
    return { hip: [0, FLOOR, 0], up: deg(3), front: UP, chestUp: deg(22), head: deg(34), ...arms((s) => dirs([a[0], a[1], -s * 0.05], a)), ...legs(() => dirs(l, l, l)) }
  } },
  'long-lever-plank': { view: [-28, 12], pose: (p) => {
    const sh: V = [1.36, 0.31 + 0.006 * p, 0]
    const foot: V = [0.02, 0.15, 0]
    const d = deg((Math.atan2(sh[1] - foot[1], sh[0] - foot[0]) * 180) / Math.PI)
    const ex = Math.sqrt(BONE.upper ** 2 - (sh[1] - 0.05) ** 2)
    return {
      hip: add(foot, mul(d, LEG - 0.002)), up: d, front: DOWN, head: deg(0),
      ...arms((s) => dirs([ex, 0.05 - sh[1], 0], [1, 0, -s * 0.3])),
      ...legs((s) => to([foot[0], foot[1], s * BONE.hip], DOWN, [0.25, -1, 0])),
    }
  } },
  'slider-rollout': { view: [-28, 12],
    props: (p) => [{ kind: 'towel', at: [lerp(0.55, 1.12, p) + 0.04, 0, 0], size: [0.24, 0.5] }],
    pose: (p) => {
      const thigh = deg(lerp(86, 36, p))
      const hip = add([0, 0.06, 0], mul(thigh, BONE.thigh))
      const hand: V = [lerp(0.55, 1.12, p), PALM, 0]
      const up = deg(lerp(2, 4, p))
      return {
        hip, up, front: DOWN, head: deg(-4),
        ...arms((s) => to([hand[0], PALM, s * 0.19], [-0.3, 0.5, s], FWD)),
        ...legs((s) => to([-0.415, 0.07, s * 0.1], [1, -0.4, 0], [-1, -0.1, 0])),
      }
    } },
  'side-plank': { view: [-12, 10], pose: (p) => side(lerp(0.362, 0.37, p), 0) },
  'side-plank-dip': { view: [-12, 10], pose: (p) => side(lerp(0.41, 0.22, p), 0) },
  'star-side-plank': { view: [-12, 10], pose: (p) => side(lerp(0.362, 0.37, p), 32) },

  'bent-knee-raise': { view: SUPINE, pose: (p) => {
    // The lower back curls up at the top
    const curl = lerp(0, -32, Math.max(0, (p - 0.45) / 0.55))
    const up = deg(curl)
    const waist: V = [BONE.belly, FLOOR, 0]
    const thigh = lerp(140, 52, p)
    return {
      hip: sub(waist, mul(up, BONE.belly)), up, front: UP, chestUp: FWD, head: deg(3), ...handsDown,
      ...legs(() => dirs(deg(thigh), deg(lerp(212, 160, p)), deg(lerp(175, 120, p)))),
    }
  } },
  'straight-leg-raise': { view: SUPINE, pose: (p) => {
    const curl = lerp(0, -20, Math.max(0, (p - 0.6) / 0.4))
    const up = deg(curl)
    const l = deg(lerp(173, 84, p))
    return {
      hip: sub([BONE.belly, FLOOR, 0], mul(up, BONE.belly)), up, front: UP, chestUp: FWD, head: deg(3), ...handsDown,
      ...legs(() => dirs(l, l, deg(lerp(150, 75, p)))),
    }
  } },
}
