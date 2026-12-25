/** The training day rolls over at 4 AM, so a session finished after midnight counts for the evening before. */
export const ROLLOVER_HOUR = 4

const pad = (n: number) => String(n).padStart(2, '0')
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function trainingDay(now: Date): string {
  const d = new Date(now)
  if (d.getHours() < ROLLOVER_HOUR) d.setDate(d.getDate() - 1)
  return keyOf(d)
}
/** Noon avoids daylight-saving edge cases. */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export function addDays(key: string, n: number): string {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return keyOf(d)
}
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5)
/** 0 = Monday */
export const weekday = (key: string) => (fromKey(key).getDay() + 6) % 7
export const mondayOf = (key: string) => addDays(key, -weekday(key))
export const daysInMonth = (key: string) => {
  const d = fromKey(key)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
}
