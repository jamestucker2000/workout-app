import type { Pose, V } from './skeleton'

export type Prop =
  /** solid box from corner to corner */
  | { kind: 'box'; min: V; max: V; ghost?: boolean }
  | { kind: 'line'; a: V; b: V; width: number }
  | { kind: 'towel'; at: V; size: [number, number] }
  | { kind: 'pack'; at: V }

export interface Clip {
  /** p runs 0 (start) to 1 (end of the first phase). `t` is the loop position, for circles. */
  pose: (p: number, t: number) => Pose
  /** degrees: yaw turns around the figure, pitch looks down on it */
  view: [number, number]
  props?: (p: number) => Prop[]
}
