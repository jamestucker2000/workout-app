import type { Muscle } from '../data/types'
import { add, lerp, mix, mul, norm, solve, type Joints, type LimbJoints, type V } from './skeleton'
import type { Clip, Prop } from './types'

/** Colours are RGB so shading can be computed. */
type RGB = [number, number, number]
const SKIN: RGB = [168, 178, 190]
const SHORTS: RGB = [62, 74, 96]
const HOT: RGB = [255, 122, 92]
const HAIR: RGB = [46, 52, 66]
const SHOE: RGB = [226, 230, 235]
const PROP: RGB = [74, 88, 108]
const INK = '#10141b'

interface Part { a: V; b: V; ra: number; rb: number; c: RGB; /** draw nudge towards the viewer */ lift?: number }

/** Builds the body from joints: a base shape plus separate muscles that can light up. */
export function bodyParts(j: Joints, active: ReadonlySet<Muscle>): Part[] {
  const out: Part[] = []
  // Working muscles are nudged forward so the base shapes never hide them
  const put = (a: V, b: V, ra: number, rb: number, c: RGB, lift = 0) => out.push({ a, b, ra, rb, c, lift: c === HOT ? lift + 0.02 : lift })
  const col = (...m: Muscle[]): RGB => (m.some((x) => active.has(x)) ? HOT : SKIN)
  const at = (base: V, r: number, u: number, f: number): V => add(base, add(mul(j.chestRight, r), add(mul(j.chestUp, u), mul(j.chestFront, f))))
  const low = (base: V, r: number, u: number, f: number): V => add(base, add(mul(j.right, r), add(mul(j.up, u), mul(j.front, f))))

  // Pelvis and waist
  put(low(j.hip, -0.06, 0.02, 0), low(j.hip, 0.06, 0.02, 0), 0.105, 0.105, SHORTS)
  put(low(j.hip, 0, 0.09, 0), j.waist, 0.1, 0.1, SKIN)
  put(j.waist, at(j.waist, 0, 0.1, 0), 0.1, 0.115, SKIN)
  for (const s of [1, -1]) {
    // Ribcage, chest, shoulder blades and lats
    put(at(j.waist, s * 0.05, 0.03, 0), at(j.waist, s * 0.085, 0.19, 0), 0.075, 0.085, SKIN)
    put(at(j.waist, s * 0.045, 0.17, 0.06), at(j.waist, s * 0.115, 0.2, 0.045), 0.062, 0.055, col('chest'), 0.03)
    put(at(j.waist, s * 0.075, -0.02, -0.045), at(j.waist, s * 0.125, 0.15, -0.035), 0.04, 0.062, col('lats'), 0.02)
    put(at(j.waist, s * 0.03, 0.24, -0.045), at(j.waist, s * 0.13, 0.255, -0.03), 0.055, 0.042, col('traps'), 0.02)
    put(low(j.hip, s * 0.085, 0.1, 0.025), low(j.waist, s * 0.09, 0, 0.02), 0.036, 0.042, col('obliques'), 0.025)
    put(low(j.hip, s * 0.03, 0.1, -0.075), low(j.waist, s * 0.03, 0.02, -0.075), 0.03, 0.032, col('lowerBack'), 0.02)
    // Abs: three pairs
    put(low(j.hip, s * 0.029, 0.09, 0.088), low(j.hip, s * 0.029, 0.125, 0.09), 0.027, 0.027, col('abs'), 0.04)
    put(low(j.hip, s * 0.03, 0.17, 0.09), low(j.waist, s * 0.03, -0.035, 0.09), 0.028, 0.028, col('abs'), 0.04)
    put(at(j.waist, s * 0.03, 0.025, 0.092), at(j.waist, s * 0.03, 0.06, 0.09), 0.029, 0.029, col('abs'), 0.04)
  }
  // Neck and head
  put(at(j.neck, 0, -0.02, -0.01), mix(j.neck, j.head, 0.6), 0.055, 0.048, SKIN)
  const headUp = norm([j.head[0] - j.neck[0], j.head[1] - j.neck[1], j.head[2] - j.neck[2]])
  const crown = add(j.head, mul(headUp, 0.05))
  put(add(j.head, add(mul(headUp, -0.025), mul(j.chestFront, 0.02))), crown, 0.077, 0.09, SKIN)
  put(add(crown, add(mul(j.chestFront, -0.035), mul(headUp, 0.0))), add(crown, add(mul(headUp, 0.035), mul(j.chestFront, 0.012))), 0.084, 0.077, HAIR, 0.005)
  put(add(j.head, add(mul(j.chestFront, 0.09), mul(headUp, -0.01))), add(j.head, add(mul(j.chestFront, 0.092), mul(headUp, 0.012))), 0.016, 0.012, SKIN, 0.03)

  for (const [L, s] of [[j.armR, 1], [j.armL, -1]] as [LimbJoints, number][]) {
    // The elbow points along `pole`, so biceps sit on the other side
    const inner = mul(L.pole, -1)
    const bone = (t: number, o: number, side: V): V => add(mix(L.root, L.mid, t), mul(side, o))
    put(L.root, L.mid, 0.045, 0.036, SKIN)
    put(bone(0.28, 0.027, L.pole), bone(0.74, 0.02, L.pole), 0.036, 0.029, col('triceps'), 0.004)
    put(bone(0.32, 0.026, inner), bone(0.76, 0.02, inner), 0.036, 0.03, col('biceps'), 0.004)
    const rear = active.has('rearDelts'), front = active.has('delts')
    put(add(L.root, mul(j.chestFront, 0.02)), bone(0.24, 0.008, mul(j.chestRight, s)), 0.06, 0.044, front ? HOT : SKIN, 0.012)
    put(add(L.root, mul(j.chestFront, -0.03)), add(bone(0.2, 0.01, mul(j.chestRight, s)), mul(j.chestFront, -0.02)), 0.05, 0.04, rear ? HOT : front ? HOT : SKIN, 0.01)
    put(L.mid, L.end, 0.036, 0.024, SKIN)
    put(add(mix(L.mid, L.end, 0.12), mul(inner, 0.005)), mix(L.mid, L.end, 0.5), 0.038, 0.03, col('forearms'), 0.004)
    put(L.end, L.tip, 0.028, 0.02, SKIN, 0.006)
  }
  for (const L of [j.legR, j.legL]) {
    const knee = L.pole, behind = mul(L.pole, -1)
    const th = (t: number, o: number, side: V): V => add(mix(L.root, L.mid, t), mul(side, o))
    const sh = (t: number, o: number, side: V): V => add(mix(L.mid, L.end, t), mul(side, o))
    put(L.root, L.mid, 0.075, 0.046, SKIN)
    put(add(L.root, mul(j.front, -0.05)), add(th(0.12, 0.02, behind), mul(j.front, -0.03)), 0.08, 0.07, active.has('glutes') ? HOT : SHORTS, 0.012)
    put(th(0, 0.008, knee), th(0.4, 0.012, knee), 0.083, 0.072, SHORTS, 0.002)
    put(th(0.36, 0.024, knee), th(0.84, 0.014, knee), 0.056, 0.043, col('quads'), 0.008)
    put(th(0.36, 0.028, behind), th(0.84, 0.014, behind), 0.05, 0.036, col('hams'), 0.008)
    put(L.mid, L.end, 0.044, 0.031, SKIN)
    put(sh(0.16, 0.02, behind), sh(0.5, 0.016, behind), 0.042, 0.033, col('calves'), 0.004)
    put(L.end, L.tip, 0.041, 0.03, SHOE, 0.006)
  }
  return out
}

export interface Frame { yaw: number; pitch: number; scale: number; cx: number; cy: number }
type P2 = [number, number, number]

function projector(yaw: number, pitch: number) {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
  /** x right, y up, depth towards the viewer */
  return (v: V): P2 => {
    const x = v[0] * ca + v[2] * sa
    const z = -v[0] * sa + v[2] * ca
    return [x, v[1] * cb - z * sb, v[1] * sb + z * cb]
  }
}

const corners = (min: V, max: V): V[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]])

/** Picks a scale and centre that keep the whole movement in view. */
export function fit(clip: Clip, w: number, h: number, pad = 14): Frame {
  const pr = projector(...clip.view)
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  const grow = (v: V, r: number) => {
    const q = pr(v)
    x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r)
  }
  for (let i = 0; i <= 8; i++) for (const t of [0.1, 0.35, 0.6, 0.85]) {
    for (const b of bodyParts(solve(clip.pose(i / 8, t)), new Set())) { grow(b.a, b.ra); grow(b.b, b.rb) }
    for (const q of clip.props?.(i / 8) ?? []) {
      // Tall walls and frames may run off the top; only their lower part must fit
      if (q.kind === 'box' && q.max[1] < 1.2) corners(q.min, q.max).forEach((c) => grow(c, 0))
      if (q.kind === 'line') { grow(q.a, 0); grow(q.b, 0) }
    }
  }
  const scale = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (y1 - y0), h / 1.15)
  return { yaw: clip.view[0], pitch: clip.view[1], scale, cx: w / 2 - ((x0 + x1) / 2) * scale, cy: h / 2 + ((y0 + y1) / 2) * scale }
}

const rgb = (c: RGB, k: number) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k)))).join(',')})`

export function drawScene(ctx: CanvasRenderingContext2D, clip: Clip, p: number, t: number, f: Frame, active: ReadonlySet<Muscle>) {
  const pr = projector(f.yaw, f.pitch)
  const px = (v: V): P2 => { const q = pr(v); return [f.cx + q[0] * f.scale, f.cy - q[1] * f.scale, q[2]] }
  const parts = bodyParts(solve(clip.pose(p, t)), active)
  const props = clip.props?.(p) ?? []
  const poly = (pts: P2[]) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath() }

  // Soft shadow on the floor
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(0,0,0,0.38)'
  ctx.lineWidth = 0.13 * f.scale
  ctx.beginPath()
  for (const b of parts) {
    const a = px([b.a[0], 0, b.a[2]]), c = px([b.b[0], 0, b.b[2]])
    ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0] + 0.01, c[1])
  }
  ctx.stroke()

  const queue: { z: number; draw: () => void }[] = []
  for (const q of props) queue.push(...propDraws(ctx, q, px, poly, f))
  for (const b of parts) {
    const a = px(b.a), c = px(b.b)
    queue.push({ z: (a[2] + c[2]) / 2 + (b.lift ?? 0), draw: () => capsule(ctx, a, c, b.ra * f.scale, b.rb * f.scale, b.c, f.scale) })
  }
  queue.sort((m, n) => m.z - n.z)
  for (const q of queue) q.draw()
}

function capsule(ctx: CanvasRenderingContext2D, a: P2, b: P2, ra: number, rb: number, c: RGB, scale: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const d = Math.hypot(dx, dy)
  const outline = () => {
    ctx.beginPath()
    if (d <= Math.abs(ra - rb) + 0.01) {
      const big = ra >= rb ? a : b
      ctx.arc(big[0], big[1], Math.max(ra, rb), 0, Math.PI * 2)
    } else {
      const dir = Math.atan2(dy, dx), k = Math.acos((ra - rb) / d)
      ctx.arc(a[0], a[1], ra, dir + k, dir - k + Math.PI * 2)
      ctx.arc(b[0], b[1], rb, dir - k, dir + k)
      ctx.closePath()
    }
  }
  outline()
  // One light, up and to the left, for the whole figure
  const r = Math.max(ra, rb), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  let nx = d > 1 ? -dy / d : -0.6, ny = d > 1 ? dx / d : -0.8
  if (nx * -0.5 + ny * -0.85 < 0) { nx = -nx; ny = -ny }
  const depth = lerp(0.8, 1.04, Math.max(0, Math.min(1, (a[2] + b[2]) / 2 + 0.5)))
  const g = ctx.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r)
  g.addColorStop(0, rgb(c, 1.14 * depth)); g.addColorStop(0.45, rgb(c, 0.95 * depth)); g.addColorStop(1, rgb(c, 0.58 * depth))
  ctx.fillStyle = g
  ctx.strokeStyle = INK
  ctx.lineWidth = Math.max(1, 0.007 * scale)
  ctx.stroke(); ctx.fill()
}

function propDraws(ctx: CanvasRenderingContext2D, q: Prop, px: (v: V) => P2, poly: (p: P2[]) => void, f: Frame) {
  const line = rgb(PROP, 1.25)
  if (q.kind === 'line') {
    const a = px(q.a), b = px(q.b)
    return [{ z: (a[2] + b[2]) / 2, draw: () => {
      ctx.strokeStyle = rgb(q.width < 0.034 ? [214, 196, 160] : PROP, q.width < 0.034 ? 1 : 0.85)
      ctx.lineWidth = q.width * f.scale; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke()
    } }]
  }
  if (q.kind === 'towel') {
    const [w, d] = q.size, [x, , z] = q.at
    const pts = ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]).map(([u, v]) => px([x + u, 0.012, z + v]))
    return [{ z: -9, draw: () => { poly(pts); ctx.fillStyle = 'rgb(150,132,100)'; ctx.fill() } }]
  }
  if (q.kind === 'pack') {
    const c = px(q.at), s = f.scale
    return [{ z: c[2] + 0.12, draw: () => {
      ctx.fillStyle = rgb([96, 122, 168], 0.9); ctx.strokeStyle = INK; ctx.lineWidth = 2
      const w = 0.27 * s, h = 0.34 * s, x = c[0] - w / 2, y = c[1] - 0.02 * s, r = 0.07 * s
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
      ctx.fill(); ctx.stroke()
      ctx.fillStyle = rgb([96, 122, 168], 0.65); ctx.fillRect(x + w * 0.18, y + h * 0.52, w * 0.64, h * 0.3)
    } }]
  }
  const c = corners(q.min, q.max).map(px)
  // Only faces that point at the viewer
  const faces = ([[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [2, 3, 7, 6], [0, 4, 5, 1]])
    .map((ix, i) => ({ pts: ix.map((k) => c[k]), shade: [0.6, 0.8, 0.68, 0.68, 1.12, 0.5][i] }))
    .filter(({ pts }) => (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) > 0.01)
  const mid = px(mix(q.min, q.max, 0.5))
  const thin = q.max[0] - q.min[0] < 0.09 && q.max[2] - q.min[2] > 0.5
  const z = q.ghost && thin ? -8 : mid[2]
  return [{ z, draw: () => {
    ctx.save()
    if (q.ghost) ctx.globalAlpha = thin ? 0.5 : 0.62
    for (const face of faces) { poly(face.pts); ctx.fillStyle = rgb(PROP, face.shade); ctx.fill(); ctx.strokeStyle = line; ctx.globalAlpha *= 1; ctx.lineWidth = 1; ctx.stroke() }
    ctx.restore()
  } }]
}
