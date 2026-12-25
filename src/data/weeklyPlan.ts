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

export const NIGHTS: Record<NightId, Night> = {
  upperA: {
    id: 'upperA', name: 'Upper A', focus: 'Chest, back, biceps', kind: 'strength', rest: 75,
    warmup: ['arm-circles', 'wrist-rocks', 'scap-pushup'],
    blocks: [b('push', 'row', 3), b('shoulders', 'rearDelt', 3), b('biceps', 'triceps', 2)],
    cooldown: ['doorway-stretch', 'childs-pose'],
  },
  core: {
    id: 'core', name: 'Abs & hips', focus: 'Abs, obliques, glutes', kind: 'strength', rest: 60,
    warmup: ['cat-cow', 'hip-9090', 'worlds-greatest'],
    blocks: [b('thrust', 'frontCore', 3), b('calves', 'sideCore', 2), b('legRaise', 'sideCore', 2)],
    cooldown: ['childs-pose', 'figure-four'],
  },
  upperB: {
    id: 'upperB', name: 'Upper B', focus: 'Shoulders, back, biceps', kind: 'strength', rest: 75,
    warmup: ['arm-circles', 'wrist-rocks', 'scap-pushup'],
    blocks: [b('shoulders', 'rowUnderhand', 3), b('push', 'biceps', 3), b('triceps', 'frontCore', 2)],
    cooldown: ['doorway-stretch', 'open-book'],
  },
  recoveryA: {
    id: 'recoveryA', name: 'Recovery', focus: 'Calves, hips, upper back', kind: 'recovery', rest: 0,
    warmup: ['calf-stretch', 'hip-9090', 'couch-stretch', 'open-book', 'figure-four', 'legs-up-wall'], blocks: [], cooldown: [],
  },
  upperC: {
    id: 'upperC', name: 'Upper C', focus: 'Chest, arms, abs', kind: 'strength', rest: 75,
    warmup: ['arm-circles', 'cat-cow', 'scap-pushup'],
    blocks: [b('push', 'row', 3), b('triceps', 'biceps', 3), b('rearDelt', 'frontCore', 2)],
    cooldown: ['doorway-stretch', 'childs-pose'],
  },
  legs: {
    id: 'legs', name: 'Legs & abs', focus: 'Legs, lower abs, biceps', kind: 'strength', rest: 90,
    warmup: ['hip-9090', 'worlds-greatest', 'deep-squat'],
    blocks: [b('quads', 'legRaise', 3), b('hams', 'revNordic', 2), b('calves', 'biceps', 2)],
    cooldown: ['couch-stretch', 'figure-four'],
  },
  recoveryB: {
    id: 'recoveryB', name: 'Recovery', focus: 'Full-body mobility', kind: 'recovery', rest: 0,
    warmup: ['cat-cow', 'worlds-greatest', 'deep-squat', 'doorway-stretch', 'childs-pose', 'legs-up-wall'], blocks: [], cooldown: [],
  },
}

/** Monday first */
export const DEFAULT_ORDER: NightId[] = ['upperA', 'core', 'upperB', 'recoveryA', 'upperC', 'legs', 'recoveryB']
