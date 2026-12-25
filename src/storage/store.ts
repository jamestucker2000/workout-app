import { DEFAULT_ORDER, NIGHTS } from '../data/weeklyPlan'
import { LADDER, LADDERS, rangeFor } from '../data/ladders'
import { freshLadder, freshLadders } from '../engine/progression'
import type { AppData } from '../engine/types'

export const KEY = 'tenpm.data'
const VERSION = 1

export const freshData = (startDay: string): AppData => ({
  version: VERSION, startDay, onboarded: false,
  settings: {
    table: true, backpack: false, handstands: false, order: [...DEFAULT_ORDER],
    weightUnit: 'kg', lengthUnit: 'cm', sound: true, overrideSilent: false, keepAwake: true,
  },
  ladders: freshLadders(), sessions: [], measurements: [],
})

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x)
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

/** Checks and repairs saved or imported data. Throws if it is not ours. Future versions migrate here. */
export function parseData(raw: unknown): AppData {
  if (!isObj(raw) || !isNum(raw.version) || !isDay(raw.startDay) || !Array.isArray(raw.sessions) || !isObj(raw.ladders)) {
    throw new Error('This is not a workout backup file.')
  }
  if (raw.version > VERSION) throw new Error('This backup is from a newer version of the app. Reload the app and try again.')
  const base = freshData(raw.startDay)
  const d = raw as unknown as AppData
  const settings = { ...base.settings, ...(isObj(raw.settings) ? d.settings : {}) }
  const order = settings.order
  if (!Array.isArray(order) || order.length !== 7 || !order.every((n) => n in NIGHTS)) settings.order = [...DEFAULT_ORDER]

  const ladders = { ...base.ladders }
  for (const l of LADDERS) {
    const s = d.ladders[l.id]
    if (!isObj(s) || !isNum(s.tier) || !isNum(s.target)) continue
    const tier = Math.max(0, Math.min(LADDER[l.id].tiers.length - 1, Math.round(s.tier)))
    const [lo, hi] = rangeFor(l.id, LADDER[l.id].tiers[tier])
    ladders[l.id] = { ...freshLadder(l.id, tier), ...s, tier, target: Math.max(lo, Math.min(hi, Math.round(s.target))) }
  }
  const sessions = d.sessions
    .filter((s) => isObj(s) && isDay(s.day) && s.night in NIGHTS && Array.isArray(s.sets) && isNum(s.startedAt) && isNum(s.seconds))
    .map((s) => ({ ...s, changes: Array.isArray(s.changes) ? s.changes : [], sets: s.sets.filter((x) => isObj(x) && x.ladder in LADDER && isNum(x.reps)) }))
  const measurements = (Array.isArray(d.measurements) ? d.measurements : [])
    .filter((m) => isObj(m) && isDay(m.day) && isNum(m.value) && isNum(m.at) && ['weight', 'bicepL', 'bicepR', 'waist'].includes(m.kind))
  return { ...base, ...d, version: VERSION, settings, ladders, sessions, measurements }
}

export function load(today: string): { data: AppData; recovered: boolean } {
  let text: string | null = null
  try { text = localStorage.getItem(KEY) } catch { /* storage blocked */ }
  if (!text) return { data: freshData(today), recovered: false }
  try {
    return { data: parseData(JSON.parse(text)), recovered: false }
  } catch {
    // Keep the unreadable copy so nothing is lost silently.
    try { localStorage.setItem(`${KEY}.broken`, text) } catch { /* full */ }
    return { data: freshData(today), recovered: true }
  }
}
export function save(d: AppData): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(d)); return true } catch { return false }
}
