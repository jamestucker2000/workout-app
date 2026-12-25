import { describe, expect, it } from 'vitest'
import { CLIPS } from '../src/animation/clips'
import { fit } from '../src/animation/draw'
import { len, solve, sub, type LimbJoints, type V } from '../src/animation/skeleton'
import { beatAt, loopSeconds } from '../src/animation/timing'
import { EXERCISES } from '../src/data/exercises'

const N = 40
describe('animations', () => {
  it('exist for every exercise, with none left over', () => {
    expect(Object.keys(CLIPS).sort()).toEqual(EXERCISES.map((e) => e.id).sort())
  })
  for (const e of EXERCISES) {
    it(`${e.id}: stays in reach, above the floor, and moves without jumps`, () => {
      const clip = CLIPS[e.id]
      let prev: V[] | null = null
      for (let i = 0; i <= N; i++) {
        const j = solve(clip.pose(i / N, 0.1))
        expect(j.miss, `reach at ${i / N}`).toBeLessThan(0.013)
        const limbs: LimbJoints[] = [j.armR, j.armL, j.legR, j.legL]
        const pts: V[] = [j.hip, j.waist, j.neck, j.head, ...limbs.flatMap((l) => [l.root, l.mid, l.end])]
        for (const p of pts) {
          expect(p.every(Number.isFinite)).toBe(true)
          expect(p[1], `floor at ${i / N}`).toBeGreaterThan(0.005)
        }
        // A knee or elbow that snaps to the other side shows up as a big step between frames
        if (prev && e.id !== 'arm-circles') pts.forEach((p, k) => expect(len(sub(p, prev![k])), `jump at ${i / N}`).toBeLessThan(0.09))
        prev = pts
      }
      const f = fit(clip, 340, 260)
      expect(f.scale).toBeGreaterThan(60)
    })
  }
  it('keeps planted hands and feet still', () => {
    const still: Record<string, ('armR' | 'armL' | 'legR' | 'legL')[]> = {
      pushup: ['armR', 'armL', 'legR', 'legL'], 'archer-pushup': ['armR', 'armL', 'legR', 'legL'], 'pike-pushup': ['armR', 'armL', 'legR', 'legL'],
      'table-row': ['armR', 'armL', 'legR', 'legL'], 'table-curl': ['armR', 'armL', 'legR', 'legL'], 'doorframe-row': ['armR', 'armL', 'legR', 'legL'],
      'split-squat': ['legR', 'legL'], 'one-leg-bridge': ['legL'], 'side-plank-dip': [], 'prone-lat-slide': ['armR', 'armL'], 'floor-triceps': ['armR', 'armL', 'legR', 'legL'],
    }
    for (const [id, limbs] of Object.entries(still)) for (const l of limbs) {
      const a = solve(CLIPS[id].pose(0, 0))[l].end
      for (let i = 1; i <= 10; i++) expect(len(sub(a, solve(CLIPS[id].pose(i / 10, 0))[l].end)), `${id} ${l}`).toBeLessThan(0.014)
    }
  })
  it('follows the tempo', () => {
    expect(loopSeconds([3, 1, 1, 0.5])).toBe(5.5)
    expect(beatAt([3, 1, 1, 0.5], 3.5)).toMatchObject({ p: 1, phase: 1 })
    expect(beatAt([3, 1, 1, 0.5], 1.5).p).toBeCloseTo(0.5)
    expect(beatAt([3, 1, 1, 0.5], 5.2)).toMatchObject({ p: 0, phase: 3 })
  })
})
