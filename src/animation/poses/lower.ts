import type { Clip } from '../types'
import { ARM, BONE, TORSO, add, deg, lerp, mix, mul, norm, sub, type Limb, type Pose, type V } from '../skeleton'
import { ANKLE, BACK, DOWN, FWD, PALM, SEAT, UP, arms, chair, dirs, legs, smooth, to, wall } from '../helpers'

const VIEW: [number, number] = [-34, 9]
const onHips = (hip: V, s: number): Limb => to([hip[0] + 0.05, hip[1] + 0.08, hip[2] + s * 0.17], [-0.6, 0, s], [0.6, -0.4, -s * 0.5])
const TIPTOE: V = [0.35, -1, 0]

/** Front foot flat, back toes down (or up on a chair). */
const split = (front: number, backAnkle: V, top: V, low: V, tilt: [number, number]) => (p: number): Pose => {
  const hip = mix(top, low, p)
  return {
    hip, up: deg(lerp(tilt[0], tilt[1], p)), front: FWD,
    ...arms((s) => onHips(hip, s)),
    legR: to([front, ANKLE, BONE.hip], [1, 0.2, 0], FWD),
    legL: to(backAnkle, [0.6, -1, 0], backAnkle[1] > 0.3 ? [-1, -0.3, 0] : TIPTOE),
  }
}
const rfess = split(0.36, [-0.56, SEAT + 0.08, -BONE.hip], [0.08, 0.86, 0], [0.02, 0.5, 0], [86, 78])

const shrimp = (held: boolean) => (p: number): Pose => {
  const hip: V = mix([-0.02, 0.92, 0], [-0.2, 0.45, 0], p)
  const back: V = mix([-0.32, 0.5, -BONE.hip], [-0.56, 0.16, -BONE.hip], p)
  const reach = deg(lerp(-60, 5, p))
  return {
    hip, up: deg(lerp(82, 58, p)), front: FWD, head: deg(lerp(88, 72, p)),
    legR: to([0, ANKLE, BONE.hip], [1, 0.2, 0], FWD),
    legL: to(back, [0.5, -1, 0], [-0.5, 0.8, 0]),
    armR: dirs(reach, reach),
    armL: held ? to([0.34, 0.965, -0.28], [-0.2, -1, -0.4]) : dirs(reach, reach),
  }
}

const nordic = (depth: number, held = false) => (p: number): Pose => {
  const knee: V = [0, 0.06, 0]
  const d = deg(lerp(90, 90 + depth, p))
  const hip = add(knee, mul(d, BONE.thigh))
  return {
    hip, up: d, front: [d[1], -d[0], 0],
    ...legs((s) => to([-0.415, 0.07, s * BONE.hip], [1, 0, 0], [-1, -0.1, 0])),
    armR: dirs([d[1] * 0.5, -0.8, -0.3], [d[1] * 0.7, 0.75, -0.55]),
    armL: held ? to([-0.16, SEAT + 0.055, -0.3], [-1, 0.2, -0.2]) : dirs([d[1] * 0.5, -0.8, 0.3], [d[1] * 0.7, 0.75, 0.55]),
  }
}

/** Face up with the shoulders fixed. Hip height sets the bridge. */
const SH: V = [0.5, 0.1, 0]
const flatArms = arms((s) => dirs([-1, -0.12, -s * 0.35], [-1, -0.03, -s * 0.15]))
const bridge = (height: number, legL: Limb, legR: Limb): Pose => {
  const a = (Math.asin((height - SH[1]) / TORSO) * 180) / Math.PI
  const d = deg(-a)
  return { hip: sub(SH, mul(d, TORSO)), up: d, front: [-d[1], d[0], 0], head: deg(4), ...flatArms, legL, legR }
}
const free = (p: number, reach: number): Limb => dirs(deg(lerp(reach, reach - 8, p)), deg(lerp(reach + 6, reach - 4, p)), deg(reach - 60))
const TOEUP: V = [-0.3, 1, 0]

const SLIDER: [number, number] = [-30, 14]
const sliderClip = (one: boolean, lowering: boolean): Clip => ({
  view: SLIDER,
  props: (p) => [{ kind: 'towel', at: [lerp(-0.42, -0.8, p), 0, one ? 0.095 : 0], size: [0.24, one ? 0.2 : 0.4] }],
  pose: (p) => {
    const x = lerp(-0.42, -0.8, p)
    const h = lowering ? lerp(0.34, 0.12, smooth((p - 0.55) / 0.45)) : lerp(0.34, 0.24, p)
    const heel = (s: number) => to([x, 0.075, s * BONE.hip], UP, TOEUP)
    return bridge(h, heel(1), one ? free(p, 125) : heel(-1))
  },
})

export const lower: Record<string, Clip> = {
  'split-squat': { view: VIEW, pose: split(0.38, [-0.5, 0.17, -BONE.hip], [-0.04, 0.8, 0], [-0.06, 0.47, 0], [90, 86]) },
  'rear-foot-split-squat': { view: VIEW, props: () => chair(-0.42, -1, -0.05, false), pose: rfess },
  'one-half-split-squat': { view: VIEW, props: () => chair(-0.42, -1, -0.05, false), pose: rfess },
  'assisted-shrimp': { view: VIEW, props: () => chair(0.78, -1, -0.32, true, 0.5), pose: shrimp(true) },
  'shrimp-squat': { view: VIEW, pose: shrimp(false) },
  'assisted-reverse-nordic': { view: VIEW, props: () => chair(0.06, -1, -0.45, false), pose: nordic(20, true) },
  'partial-reverse-nordic': { view: VIEW, pose: nordic(32) },
  'reverse-nordic': { view: VIEW, pose: nordic(58) },

  'long-bridge': { view: SLIDER, pose: (p) => bridge(lerp(0.12, 0.34, p), to([-0.72, 0.075, BONE.hip], UP, TOEUP), free(p, 128)) },
  'slider-lowering': sliderClip(false, true),
  'slider-curl': sliderClip(false, false),
  'one-leg-slider-curl': sliderClip(true, false),
  'one-leg-bridge': { view: SLIDER, pose: (p) => bridge(lerp(0.12, 0.38, p), to([-0.4, ANKLE, BONE.hip], UP, BACK), free(p, 122)) },
  'chair-hip-thrust': { view: SLIDER, props: () => chair(0.42, 1, 0, false), pose: (p) => {
    const sh: V = [0.5, SEAT + 0.11, 0]
    const d = deg(lerp(48, 3, p))
    return {
      hip: sub(sh, mul(d, TORSO)), up: d, front: [-d[1], d[0], 0], head: deg(lerp(75, 42, p)),
      ...arms((s) => dirs([-0.35, -0.5, -s], [0.9, 0.12, -s * 0.5])),
      legL: to([-0.44, ANKLE, BONE.hip], [-0.2, 1, 0], BACK), legR: free(p, 118),
    }
  } },
}

const allFours = (rock = 0): Pick<Pose, 'legR' | 'legL' | 'hip'> => ({
  hip: [rock, 0.47, 0], ...legs((s) => to([-0.42, 0.07, s * 0.1], [1, -0.4, 0], [-1, -0.1, 0])),
})
const breathe = (p: number) => 0.006 * p

export const mobility: Record<string, Clip> = {
  'cat-cow': { view: [-26, 10], pose: (p) => {
    // Rounded spine at 0, arched at 1
    const a = lerp(38, -20, p), b = lerp(-30, 26, p)
    const hipY = lerp(0.49, 0.46, p)
    const hip: V = [0, hipY, 0]
    const sh = add(add(hip, mul(deg(a), BONE.belly)), mul(deg(b), BONE.chest))
    return {
      ...allFours(), hip, up: deg(a), front: DOWN, chestUp: deg(b), head: deg(lerp(-62, 42, p)),
      ...arms((s) => to([0.5, PALM, s * 0.19], [-1, 0, s * 0.2], FWD)), shrug: [0, Math.min(0, PALM + ARM - 0.01 - sh[1]), 0],
    }
  } },
  'arm-circles': { view: [-55, 8], pose: (_p, t) => {
    const w = t * Math.PI * 4, r = 0.32
    return {
      hip: [0, 0.92, 0], up: UP, front: FWD,
      ...arms((s) => { const d: V = [Math.cos(w) * r, Math.sin(w) * r, s]; return dirs(d, d) }),
      ...legs((s) => to([0, ANKLE, s * 0.13], FWD, FWD)),
    }
  } },
  'worlds-greatest': { view: [-34, 12], pose: (p) => {
    const hip: V = [0, 0.42, 0]
    const d = deg(18)
    const turn = lerp(-0.1, 1.15, p)
    const cf: V = [Math.sin(0.3), -Math.cos(turn), Math.sin(turn)]
    // The near arm opens to the ceiling and the far arm stays on the floor
    const open = lerp(-32, 88, p) * (Math.PI / 180)
    return {
      hip, up: d, front: DOWN, chestFront: cf, head: norm([1, 0.25, 0.5 * p]),
      armL: to([0.57, PALM, -0.12], [-1, 0.2, -0.4], FWD),
      armR: dirs([0.05, Math.sin(open), Math.cos(open) * 0.9 + 0.1], [0.05, Math.sin(open), Math.cos(open) * 0.9 + 0.1]),
      legR: to([0.42, ANKLE, 0.2], [0.6, 1, 0.3], FWD),
      legL: to([-0.8, 0.17, -0.1], [0, -1, 0], TIPTOE),
    }
  } },
  'wrist-rocks': { view: [-26, 10], pose: (p) => {
    const x = lerp(-0.06, 0.13, p)
    return {
      ...allFours(x), up: deg(6), front: DOWN, head: deg(10),
      ...arms((s) => to([0.5, PALM, s * 0.19], [-1, 0, 0], FWD)),
    }
  } },
  'hip-9090': { view: [-58, 18], pose: (p) => {
    // Knees fall from one side to the other while the heels stay put
    const k = lerp(-1, 1, p)
    const z = k * 0.9, y = 0.35 + 0.65 * (1 - k * k)
    return {
      hip: [0, 0.12, 0], up: deg(118), front: FWD,
      ...arms((s) => to([-0.36, PALM, s * 0.24], [-1, 0.3, s * 0.3], [-1, 0, s * 0.4])),
      ...legs((s) => to([0.4, ANKLE, s * 0.27], [0.15, y, z], [1, 0.1, 0])),
    }
  } },
  'childs-pose': { view: [-30, 14], pose: (p) => {
    const hip: V = [lerp(-0.35, -0.375, p), lerp(0.29, 0.25, p), 0]
    return {
      hip, up: deg(lerp(-6, -10, p)), front: DOWN, chestUp: deg(lerp(-14, -20, p)), head: deg(-24),
      ...arms((s) => to([hip[0] + lerp(0.95, 1.02, p), PALM, s * 0.2], [-0.2, 1, s * 0.6], FWD)),
      ...legs((s) => to([-0.42, 0.06, s * 0.1], [1, -0.2, s * 0.35], [-1, -0.1, 0])),
    }
  } },
  'couch-stretch': { view: VIEW, pose: (p) => {
    const hip: V = [lerp(-0.02, 0.12, p), lerp(0.48, 0.44, p), 0]
    return {
      hip, up: deg(lerp(88, 92, p)), front: FWD, ...arms((s) => onHips(hip, s)),
      legR: to([0.42, ANKLE, 0.12], [1, 0.7, 0], FWD),
      legL: to([-0.5, 0.07, -0.1], [0.3, -1, 0], [-1, -0.1, 0]),
    }
  } },
  'calf-stretch': { view: VIEW, props: () => [wall(0.62)], pose: (p) => {
    const hip: V = [lerp(-0.03, 0.09, p), lerp(0.88, 0.855, p), 0]
    return {
      hip, up: deg(lerp(80, 74, p)), front: FWD,
      ...arms((s) => to([0.57, 1.3, s * 0.2], [-0.4, -1, s * 0.3], UP)),
      legR: to([0.22, ANKLE, 0.1], [1, 0.1, 0], FWD),
      legL: to([-0.26, ANKLE, -0.1], [1, 0, 0], FWD),
    }
  } },
  'figure-four': { view: [-40, 16], pose: (p) => {
    const pullIn = lerp(0, 0.09, p)
    // Near leg holds the stretch, far ankle rests across its thigh
    const knee: V = [-0.08 + pullIn, 0.52, 0.1]
    return {
      hip: [0, 0.11, 0], up: deg(2), front: UP, chestUp: deg(24), head: deg(28),
      legL: to([knee[0] - 0.4, knee[1] + 0.02, 0.11], [0.3, 1, 0], [-0.3, 1, 0]),
      legR: to([knee[0] - 0.02, knee[1] + 0.07, 0.14], [-0.35, 0.5, -1], [0, 0.6, 0.8]),
      armL: to([knee[0] + 0.07, knee[1] - 0.14, 0.19], [0.2, 0.2, 1], [-0.4, 0.2, -1]),
      armR: to([knee[0] + 0.07, knee[1] - 0.14, 0.0], [0.2, 0.4, -1], [-0.4, 0.2, 1]),
    }
  } },
  'open-book': { view: [-18, 30], pose: (p) => {
    // Lying on the left side facing the viewer; the top arm opens behind
    const turn = lerp(0, 82, p) * (Math.PI / 180)
    const cf: V = [0, Math.sin(turn), Math.cos(turn)]
    const a = lerp(0, 168, p) * (Math.PI / 180)
    const arm: V = [0.05, Math.sin(a), Math.cos(a)]
    return {
      hip: [0, 0.2, 0], up: FWD, front: [0, 0, 1], chestUp: FWD, chestFront: cf, head: [1, 0.05, 0],
      shrug: [0, lerp(0.06, 0, p), 0],
      armR: dirs(arm, arm), armL: to([0.55, 0.05, 0.5], [0.3, 0, 1], [0, 0, 1]),
      legR: to([-0.3, 0.17, 0.12], [0.1, 0.05, 1], [-0.4, 0, 1]), legL: to([-0.3, 0.06, 0.12], [0.1, -0.05, 1], [-0.4, 0, 1]),
    }
  } },
  'legs-up-wall': { view: [-30, 14], props: () => [wall(-0.26, 1.3)], pose: (p) => ({
    hip: [0, 0.11, 0], up: deg(1 + 2 * p), front: UP, chestUp: deg(1 + 5 * p), head: deg(2), shrug: [0, breathe(p), 0],
    ...arms((s) => dirs([-0.55, -0.1, -s], [-0.45, -0.05, -s * 0.8])),
    ...legs((s) => to([-0.16, 0.11 + 0.82, -s * 0.11], [1, 0.2, 0], [0.1, 1, 0])),
  }) },
  'deep-squat': { view: [-48, 10], pose: (p) => {
    const hip: V = [-0.16, lerp(0.36, 0.3, p), 0]
    return {
      hip, up: deg(lerp(66, 72, p)), front: FWD,
      ...arms((s) => to([0.3, 0.6, s * 0.025], [0.1, -0.7, s], [0.2, 1, -s * 0.05])),
      ...legs((s) => to([0.02, ANKLE, s * 0.22], [1, 0.5, s * lerp(0.55, 0.75, p)], [1, 0, s * 0.45])),
    }
  } },
  'doorway-stretch': { view: [-52, 8], props: () => [
    { kind: 'box', min: [0.12, 0, -0.56], max: [0.18, 2.05, -0.49] }, { kind: 'box', min: [0.12, 0, 0.49], max: [0.18, 2.05, 0.56] },
  ], pose: (p) => {
    const hip: V = [lerp(-0.06, 0.06, p), 0.86, 0]
    return {
      hip, up: deg(lerp(90, 84, p)), front: FWD,
      ...arms((s) => to([0.07, 1.62, s * 0.5], [0, -0.7, s], UP)),
      legR: to([0.28, ANKLE, 0.1], [1, 0.1, 0], FWD), legL: to([-0.2, ANKLE + 0.02, -0.1], [1, 0, 0], FWD),
    }
  } },
}
