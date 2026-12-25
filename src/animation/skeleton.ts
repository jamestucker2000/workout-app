/**
 * A small 3D skeleton. Units are metres, y is up, the floor is y = 0.
 * Hands and feet are given as targets, and elbows and knees are solved from them,
 * so anything that touches the floor, wall or chair stays exactly where it is.
 */
export type V = [number, number, number]
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: V) => Math.hypot(a[0], a[1], a[2])
export const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const RAD = Math.PI / 180
/** Direction in the side plane: 0 = +x (towards the head when lying), 90 = up. */
export const deg = (d: number, z = 0): V => norm([Math.cos(d * RAD), Math.sin(d * RAD), z])

export const BONE = {
  shin: 0.42, thigh: 0.43, belly: 0.24, chest: 0.27, neck: 0.1, upper: 0.29, fore: 0.26, hand: 0.1, foot: 0.17, shoulder: 0.185, hip: 0.095,
}
export const LEG = BONE.shin + BONE.thigh
export const ARM = BONE.upper + BONE.fore
export const TORSO = BONE.belly + BONE.chest

/** Either reach a point (with the joint pointing towards `pole`), or follow two directions. */
export type Limb = { to: V; pole: V; end?: V } | { a: V; b: V; end?: V }

export interface Pose {
  hip: V
  /** pelvis to chest, and the way the belly faces */
  up: V
  front: V
  chestUp?: V
  chestFront?: V
  head?: V
  /** moves the shoulder girdle, for shrugs and shoulder-blade moves */
  shrug?: V
  armR: Limb
  armL: Limb
  legR: Limb
  legL: Limb
}

export interface LimbJoints { root: V; mid: V; end: V; tip: V; pole: V }
export interface Joints {
  hip: V; waist: V; neck: V; head: V
  up: V; front: V; right: V; chestUp: V; chestFront: V; chestRight: V
  armR: LimbJoints; armL: LimbJoints; legR: LimbJoints; legL: LimbJoints
  /** how far a target was out of reach, in metres. Tests keep this at about zero. */
  miss: number
}

function solveLimb(root: V, limb: Limb, l1: number, l2: number, tipLen: number): { j: LimbJoints; miss: number } {
  let mid: V, end: V, pole: V, miss = 0
  if ('to' in limb) {
    const d = sub(limb.to, root)
    const want = len(d)
    const reach = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.0005, want))
    miss = Math.abs(want - reach)
    const dir = norm(d)
    end = add(root, mul(dir, reach))
    let p = sub(limb.pole, mul(dir, dot(limb.pole, dir)))
    if (len(p) < 1e-4) p = cross(dir, [0, 0, 1])
    pole = norm(p)
    const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach)
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along))
    mid = add(root, add(mul(dir, along), mul(pole, out)))
  } else {
    const a = norm(limb.a), b = norm(limb.b)
    mid = add(root, mul(a, l1)); end = add(mid, mul(b, l2))
    const p = sub(a, b)
    pole = len(p) < 1e-3 ? [0, -1, 0] : norm(p)
  }
  const tipDir = limb.end ? norm(limb.end) : norm(sub(end, mid))
  return { j: { root, mid, end, tip: add(end, mul(tipDir, tipLen)), pole }, miss }
}

/** Makes `front` square to `up`. */
const square = (up: V, front: V): V => {
  const f = sub(front, mul(up, dot(front, up)))
  return len(f) < 1e-4 ? norm(cross([0, 0, 1], up)) : norm(f)
}

export function solve(p: Pose): Joints {
  const up = norm(p.up)
  const front = square(up, p.front)
  const right = cross(front, up)
  const chestUp = norm(p.chestUp ?? p.up)
  const chestFront = square(chestUp, p.chestFront ?? p.front)
  const chestRight = cross(chestFront, chestUp)
  const waist = add(p.hip, mul(up, BONE.belly))
  const shoulders = add(add(waist, mul(chestUp, BONE.chest)), p.shrug ?? [0, 0, 0])
  const neck = add(waist, mul(chestUp, BONE.chest + 0.02))
  const headDir = norm(p.head ?? chestUp)
  const head = add(neck, mul(headDir, BONE.neck + 0.09))
  const aR = solveLimb(add(shoulders, mul(chestRight, BONE.shoulder)), p.armR, BONE.upper, BONE.fore, BONE.hand)
  const aL = solveLimb(add(shoulders, mul(chestRight, -BONE.shoulder)), p.armL, BONE.upper, BONE.fore, BONE.hand)
  const lR = solveLimb(add(p.hip, mul(right, BONE.hip)), p.legR, BONE.thigh, BONE.shin, BONE.foot)
  const lL = solveLimb(add(p.hip, mul(right, -BONE.hip)), p.legL, BONE.thigh, BONE.shin, BONE.foot)
  return {
    hip: p.hip, waist, neck, head, up, front, right, chestUp, chestFront, chestRight,
    armR: aR.j, armL: aL.j, legR: lR.j, legL: lL.j, miss: Math.max(aR.miss, aL.miss, lR.miss, lL.miss),
  }
}
