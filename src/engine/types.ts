import type { LadderId } from '../data/types'
import type { NightId, SlotKey } from '../data/weeklyPlan'

export interface LadderState {
  tier: number
  target: number
  /** sessions in a row with every set at the top of the range and clean tempo */
  topStreak: number
  lowStreak: number
  stall: number
  /** 0 = normal, 1 = 4s lowering, 2 = 4s lowering and 2s pause */
  tempoStep: 0 | 1 | 2
  /** no level-ups until this day */
  painUntil?: string
}

export interface SetLog {
  ladder: LadderId
  ex: string
  reps: number
  /** done on the previous, easier tier because set 1 fell short */
  fallback?: boolean
}
export type Effort = 'max' | 'good' | 'easy'

export interface SessionLog {
  day: string
  night: NightId
  startedAt: number
  seconds: number
  sets: SetLog[]
  plannedSets: number
  effort?: Effort
  /** ladders where the user said the tempo was not clean */
  unclean?: LadderId[]
  pain?: LadderId[]
  deload?: boolean
  eased?: boolean
  changes: Change[]
}
export interface Change { ladder: LadderId; kind: 'up' | 'down' | 'tempo' | 'load'; ex: string }

export type MetricKind = 'weight' | 'bicepL' | 'bicepR' | 'waist'
export interface Measurement {
  id: string
  at: number
  day: string
  kind: MetricKind
  /** kg or cm */
  value: number
  pumped?: boolean
}

export interface Settings {
  table: boolean
  backpack: boolean
  handstands: boolean
  order: NightId[]
  weightUnit: 'kg' | 'lb'
  lengthUnit: 'cm' | 'in'
  sound: boolean
  overrideSilent: boolean
  keepAwake: boolean
}

export interface AppData {
  version: 1
  startDay: string
  onboarded: boolean
  settings: Settings
  ladders: Record<LadderId, LadderState>
  sessions: SessionLog[]
  measurements: Measurement[]
  deloadUntil?: string
  easeUntil?: string
  lastBackup?: number
  active?: ActiveSession
}

export interface PlannedSlot {
  slot: SlotKey
  ladder: LadderId
  ex: string
  /** easier tier to use if set 1 falls short */
  fallbackEx?: string
  target: number
  min: number
  max: number
  tempoStep: 0 | 1 | 2
  /** already switched to the easier tier in this session */
  isFallback?: boolean
}
export type Step =
  | { kind: 'move'; phase: 'warmup' | 'cooldown'; ex: string; seconds: number }
  | { kind: 'set'; block: number; round: number; rounds: number; slot: PlannedSlot }
  | { kind: 'rest'; seconds: number; long: boolean; block: number; round: number }

export interface SessionPlan {
  day: string
  night: NightId
  steps: Step[]
  estSeconds: number
  deload: boolean
  eased: boolean
}
export interface ActiveSession {
  plan: SessionPlan
  startedAt: number
  /** total ms spent paused */
  pausedMs: number
  pausedAt?: number
  idx: number
  stepStartedAt: number
  /** keyed by step index */
  logs: Record<number, SetLog>
  extraRest: number
  pain: LadderId[]
  trimmed: number
}
