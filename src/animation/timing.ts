import type { Tempo } from '../data/types'

const ease = (x: number) => 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, x))) / 2

export interface Beat { p: number; phase: 0 | 1 | 2 | 3; /** seconds left in this phase */ left: number; /** 0-1 through the phase */ through: number }

export const loopSeconds = (t: Tempo) => t[0] + t[1] + t[2] + t[3]

/** Where the figure is, `time` seconds into the loop. */
export function beatAt(t: Tempo, time: number): Beat {
  let s = time % loopSeconds(t)
  for (const phase of [0, 1, 2, 3] as const) {
    if (s < t[phase] || phase === 3) {
      const x = t[phase] ? s / t[phase] : 0
      const p = phase === 0 ? ease(x) : phase === 1 ? 1 : phase === 2 ? 1 - ease(x) : 0
      return { p, phase, left: Math.max(0, t[phase] - s), through: Math.min(1, x) }
    }
    s -= t[phase]
  }
  return { p: 0, phase: 3, left: 0, through: 0 }
}

/** The 1½ rep: down, half up, down again, then stand. */
export function halfRep(b: Beat): number {
  if (b.phase !== 1) return b.p
  return 1 - 0.5 * Math.sin(Math.PI * b.through)
}
