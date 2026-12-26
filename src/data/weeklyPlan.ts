import type { LadderId } from './types'

export type NightId = 'upperA' | 'core' | 'upperB' | 'recoveryA' | 'upperC' | 'legs' | 'recoveryB'
/** 'row' and 'biceps' resolve to a concrete ladder from the user's settings. */
export type SlotKey = Exclude<LadderId, 'rowTable' | 'rowFloor' | 'bicepsPack'> | 'row' | 'rowUnderhand'

export interface Night {
  id: NightId
  name: string
  focus: string
  kind: 'strength' | 'recovery'
  rest: number
  warmup: string[]
  blocks: { rounds: number; a: SlotKey; b: SlotKey }[]
  cooldown: string[]
}

const b = (a: SlotKey, c: SlotKey, rounds: number) => ({ a, b: c, rounds })

/**
 * Built for 15 minutes. Abs and biceps come first, so they keep most of their weekly sets.
 * Calves and reverse Nordics are left out: walking covers calves, and deep Nordics cause the most next-day soreness.
 */
export const NIGHTS: Record<NightId, Night> = {
  upperA: {
    id: 'upperA', name: 'Upper A', focus: 'Chest, back, arms', kind: 'strength', rest: 45,
    warmup: ['wrist-rocks', 'scap-pushup'],
    blocks: [b('push', 'row', 3), b('biceps', 'triceps', 2)],
    cooldown: ['doorway-stretch', 'legs-up-wall'],
  },
  core: {
    id: 'core', name: 'Abs & hips', focus: 'Abs, obliques, glutes', kind: 'strength', rest: 45,
    warmup: ['cat-cow', 'hip-9090'],
    blocks: [b('thrust', 'frontCore', 3), b('legRaise', 'sideCore', 2)],
    cooldown: ['figure-four', 'legs-up-wall'],
  },
  upperB: {
    id: 'upperB', name: 'Upper B', focus: 'Shoulders, back, biceps, abs', kind: 'strength', rest: 45,
    warmup: ['arm-circles', 'scap-pushup'],
    blocks: [b('shoulders', 'rowUnderhand', 3), b('biceps', 'frontCore', 2)],
    cooldown: ['open-book', 'legs-up-wall'],
  },
  recoveryA: {
    id: 'recoveryA', name: 'Recovery', focus: 'Calves, hips, upper back', kind: 'recovery', rest: 0,
    warmup: ['calf-stretch', 'hip-9090', 'couch-stretch', 'open-book', 'figure-four', 'legs-up-wall'], blocks: [], cooldown: [],
  },
  upperC: {
    id: 'upperC', name: 'Upper C', focus: 'Chest, biceps, abs', kind: 'strength', rest: 45,
    warmup: ['cat-cow', 'scap-pushup'],
    blocks: [b('push', 'biceps', 3), b('rearDelt', 'frontCore', 2)],
    cooldown: ['doorway-stretch', 'legs-up-wall'],
  },
  legs: {
    id: 'legs', name: 'Legs & abs', focus: 'Legs, lower abs, biceps', kind: 'strength', rest: 50,
    warmup: ['worlds-greatest', 'deep-squat'],
    blocks: [b('quads', 'legRaise', 3), b('hams', 'biceps', 2)],
    cooldown: ['couch-stretch', 'legs-up-wall'],
  },
  recoveryB: {
    id: 'recoveryB', name: 'Recovery', focus: 'Full-body mobility', kind: 'recovery', rest: 0,
    warmup: ['cat-cow', 'worlds-greatest', 'deep-squat', 'doorway-stretch', 'childs-pose', 'legs-up-wall'], blocks: [], cooldown: [],
  },
}

/** Monday first */
export const DEFAULT_ORDER: NightId[] = ['upperA', 'core', 'upperB', 'recoveryA', 'upperC', 'legs', 'recoveryB']
