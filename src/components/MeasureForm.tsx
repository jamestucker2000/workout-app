import { useState } from 'react'
import { LIMITS, fromUnit, isArm, isPumped, toUnit, unitOf } from '../engine/body'
import type { AppData, MetricKind } from '../engine/types'

export const METRIC_NAME: Record<MetricKind, string> = { weight: 'Body weight', bicepL: 'Left biceps', bicepR: 'Right biceps', waist: 'Waist' }
const round = (n: number) => Math.round(n * 10) / 10

/** Accepts a comma or a dot as the decimal mark. Returns metric, or a message. */
export function parseMeasure(text: string, kind: MetricKind, s: AppData['settings']): number | string {
  const n = Number(text.trim().replace(',', '.'))
  if (!text.trim() || !Number.isFinite(n)) return 'Enter a number.'
  const v = fromUnit(kind, n, s)
  const [lo, hi] = LIMITS[kind]
  if (v < lo || v > hi) return `That looks off. Expected ${round(toUnit(kind, lo, s))} to ${round(toUnit(kind, hi, s))} ${unitOf(kind, s)}.`
  return v
}

export function MeasureInput({ data, kind, value, onChange, error }: { data: AppData; kind: MetricKind; value: string; onChange: (s: string) => void; error?: string }) {
  const unit = unitOf(kind, data.settings)
  const last = [...data.measurements].reverse().find((m) => m.kind === kind)
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between"><span className="font-bold">{METRIC_NAME[kind]}</span>
        {last && <span className="text-base text-dim">Last {round(toUnit(kind, last.value, data.settings))} {unit}</span>}</span>
      <span className="relative block">
        <input id={`m-${kind}`} className="field num pr-14 text-2xl font-bold" type="text" inputMode="decimal" autoComplete="off" value={value} placeholder="Skip"
          aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-dim">{unit}</span>
      </span>
      {error && <span className="mt-1 block font-bold text-butter" role="alert">{error}</span>}
    </label>
  )
}

/** Shared by the summary, Progress and onboarding. */
export function useMeasures(data: AppData, kinds: MetricKind[]) {
  const [text, setText] = useState<Partial<Record<MetricKind, string>>>({})
  const [errors, setErrors] = useState<Partial<Record<MetricKind, string>>>({})
  const read = (): { kind: MetricKind; value: number }[] | null => {
    const out: { kind: MetricKind; value: number }[] = [], bad: typeof errors = {}
    for (const k of kinds) {
      if (!text[k]?.trim()) continue
      const v = parseMeasure(text[k]!, k, data.settings)
      if (typeof v === 'string') bad[k] = v
      else out.push({ kind: k, value: v })
    }
    setErrors(bad)
    return Object.keys(bad).length ? null : out
  }
  const fields = kinds.map((k) => (
    <MeasureInput key={k} data={data} kind={k} value={text[k] ?? ''} error={errors[k]} onChange={(v) => { setText({ ...text, [k]: v }); setErrors({ ...errors, [k]: undefined }) }} />
  ))
  return { fields, read, any: Object.values(text).some((t) => t?.trim()) }
}

export function ArmGuide({ data }: { data: AppData }) {
  return (
    <div className="rounded-2xl bg-raised p-4 text-base">
      <p className="font-bold">Measure the same way each time</p>
      <p className="text-dim">Flex your arm at 90°, tape level around the thickest part, snug but not squeezing.</p>
      {isPumped(data, Date.now()) && <p className="mt-2 font-bold text-butter">You have just trained, so your arm is pumped. This reading is saved but kept off your trend.</p>}
    </div>
  )
}
export { isArm }
