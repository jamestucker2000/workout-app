import { addDays, daysBetween } from './dates'
import type { AppData, Measurement, MetricKind } from './types'

const PUMP_MS = 3 * 3600_000

/** True when a strength session finished in the last three hours. */
export function isPumped(d: AppData, at: number): boolean {
  return d.sessions.some((s) => {
    const end = s.startedAt + s.seconds * 1000
    return s.sets.length > 0 && at >= s.startedAt && at - end < PUMP_MS
  })
}
export const isArm = (k: MetricKind) => k === 'bicepL' || k === 'bicepR'

export function addMeasurement(d: AppData, m: { kind: MetricKind; value: number; at: number; day: string }): AppData {
  const entry: Measurement = { ...m, id: `${m.at}-${m.kind}` }
  if (isArm(m.kind) && isPumped(d, m.at)) entry.pumped = true
  return { ...d, measurements: [...d.measurements, entry].sort((a, b) => a.at - b.at) }
}

export interface Point { day: string; value: number }

/** One point per day (the latest entry), without pumped arm readings. */
export function series(d: AppData, kind: MetricKind): Point[] {
  const byDay = new Map<string, number>()
  for (const m of d.measurements) if (m.kind === kind && !m.pumped) byDay.set(m.day, m.value)
  return [...byDay].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, value]) => ({ day, value }))
}

/** Average of the entries in the 7 days up to each point. */
export function weeklyAverage(points: Point[]): Point[] {
  return points.map((p) => {
    const from = addDays(p.day, -6)
    const w = points.filter((q) => q.day >= from && q.day <= p.day)
    return { day: p.day, value: w.reduce((n, q) => n + q.value, 0) / w.length }
  })
}

/** Change since day one. Weight compares first-week and latest-week averages. */
export function totalChange(points: Point[], average: boolean): number | null {
  if (points.length < 2) return null
  const last = points[points.length - 1]
  if (!average) return last.value - points[0].value
  if (daysBetween(points[0].day, last.day) < 7) return last.value - points[0].value
  const first = points.filter((p) => daysBetween(points[0].day, p.day) < 7)
  const start = first.reduce((n, p) => n + p.value, 0) / first.length
  return weeklyAverage(points)[points.length - 1].value - start
}

export const armDue = (d: AppData, day: string) =>
  !d.measurements.some((m) => isArm(m.kind) && !m.pumped && daysBetween(m.day, day) < 6)
export const waistDue = (d: AppData, day: string) =>
  !d.measurements.some((m) => m.kind === 'waist' && daysBetween(m.day, day) < 28)

export const KG_PER_LB = 0.45359237
export const toUnit = (kind: MetricKind, v: number, s: AppData['settings']) =>
  kind === 'weight' ? (s.weightUnit === 'lb' ? v / KG_PER_LB : v) : s.lengthUnit === 'in' ? v / 2.54 : v
export const fromUnit = (kind: MetricKind, v: number, s: AppData['settings']) =>
  kind === 'weight' ? (s.weightUnit === 'lb' ? v * KG_PER_LB : v) : s.lengthUnit === 'in' ? v * 2.54 : v
export const unitOf = (kind: MetricKind, s: AppData['settings']) => (kind === 'weight' ? s.weightUnit : s.lengthUnit)
/** Generous limits that catch typos and mixed-up units. Metric. */
export const LIMITS: Record<MetricKind, [number, number]> = { weight: [35, 200], bicepL: [18, 60], bicepR: [18, 60], waist: [45, 160] }
