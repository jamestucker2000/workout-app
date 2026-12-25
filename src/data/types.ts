export type Mode = 'reps' | 'hold' | 'timed'
export type Muscle =
  | 'chest' | 'delts' | 'rearDelts' | 'traps' | 'lats' | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques' | 'lowerBack' | 'glutes' | 'quads' | 'hams' | 'calves'

/** seconds: way down, pause, way up, reset */
export type Tempo = [number, number, number, number]

export interface Exercise {
  id: string
  name: string
  mode: Mode
  tempo: Tempo
  perSide?: boolean
  muscles: Muscle[]
  setup: string
  cues: [string, string, string]
  /** Labels for the lowering, pause and lifting phase, when "Down/Hold/Up" would be wrong */
  phases?: [string, string, string]
  safety?: string
}

export type LadderId =
  | 'push' | 'rowTable' | 'rowFloor' | 'shoulders' | 'rearDelt' | 'triceps' | 'biceps' | 'bicepsPack'
  | 'quads' | 'revNordic' | 'hams' | 'thrust' | 'calves' | 'frontCore' | 'sideCore' | 'legRaise'

export interface Ladder {
  id: LadderId
  name: string
  kind: 'main' | 'small'
  tiers: string[]
}
