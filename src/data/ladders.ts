import type { Ladder, LadderId } from './types'
import { EX } from './exercises'

const L = (id: LadderId, name: string, kind: 'main' | 'small', ...tiers: string[]): Ladder => ({ id, name, kind, tiers })

export const LADDERS: Ladder[] = [
  L('push', 'Push-up', 'main', 'incline-pushup', 'pushup', 'diamond-pushup', 'archer-pushup', 'pseudo-planche-pushup', 'elevated-planche-pushup', 'one-arm-incline-pushup'),
  L('rowTable', 'Row', 'main', 'doorframe-row', 'bent-knee-table-row', 'table-row', 'elevated-table-row', 'archer-table-row'),
  L('rowFloor', 'Row (floor only)', 'main', 'prone-w', 'prone-lat-slide', 'supine-elbow-row', 'one-arm-lat-slide'),
  L('shoulders', 'Shoulders', 'main', 'pike-pushup', 'elevated-pike-pushup', 'hip-height-pike', 'wall-handstand-negative', 'wall-handstand-pushup'),
  L('rearDelt', 'Rear delts', 'small', 'prone-yt', 'reverse-snow-angel', 'rear-delt-lift'),
  L('triceps', 'Triceps', 'small', 'wall-triceps', 'chair-triceps', 'kneeling-triceps', 'floor-triceps'),
  L('biceps', 'Biceps', 'small', 'towel-curl', 'doorframe-curl', 'table-curl', 'one-arm-table-curl'),
  L('bicepsPack', 'Backpack biceps', 'small', 'backpack-curl'),
  L('quads', 'Quads', 'main', 'split-squat', 'rear-foot-split-squat', 'one-half-split-squat', 'assisted-shrimp', 'shrimp-squat'),
  L('revNordic', 'Reverse Nordic', 'main', 'assisted-reverse-nordic', 'partial-reverse-nordic', 'reverse-nordic'),
  L('hams', 'Hamstrings', 'main', 'long-bridge', 'slider-lowering', 'slider-curl', 'one-leg-slider-curl'),
  L('thrust', 'Hip thrust', 'small', 'one-leg-bridge', 'chair-hip-thrust'),
  L('calves', 'Calves', 'small', 'calf-raise', 'one-leg-calf-raise', 'paused-calf-raise'),
  L('frontCore', 'Front abs', 'small', 'dead-bug', 'hollow-hold', 'long-lever-plank', 'slider-rollout'),
  L('sideCore', 'Side abs', 'small', 'side-plank', 'side-plank-dip', 'star-side-plank'),
  L('legRaise', 'Leg raise', 'small', 'bent-knee-raise', 'straight-leg-raise'),
]
export const LADDER = Object.fromEntries(LADDERS.map((l) => [l.id, l])) as Record<LadderId, Ladder>

/** [min, max] target for one set. Holds are in seconds. Two-sided moves count reps per side. */
export function rangeFor(ladderId: LadderId, exId: string): [number, number] {
  const { mode, perSide } = EX[exId]
  // Two-sided moves take twice as long, so they top out sooner. This keeps full sets inside the session.
  if (mode === 'hold') return perSide ? [20, 35] : [20, 45]
  if (LADDER[ladderId].kind === 'main') return perSide ? [6, 10] : [6, 12]
  return perSide ? [8, 12] : [8, 15]
}
