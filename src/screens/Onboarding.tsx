import { useRef, useState } from 'react'
import { ExerciseFigure } from '../animation/ExerciseFigure'
import { InstallGuide } from '../components/Guides'
import { ArmGuide, useMeasures } from '../components/MeasureForm'
import { Bar, Choice, Stepper } from '../components/ui'
import { EX } from '../data/exercises'
import type { LadderId } from '../data/types'
import { addMeasurement } from '../engine/body'
import { placeFromTest } from '../engine/progression'
import type { AppData, Settings } from '../engine/types'
import { isIOS, isStandalone } from '../hooks/device'
import { readBackup } from '../storage/backup'

const tests = (s: Settings): { ladder: LadderId; ex: string; tier: number }[] => [
  { ladder: 'push', ex: 'pushup', tier: 1 },
  s.table ? { ladder: 'rowTable', ex: 'bent-knee-table-row', tier: 1 } : { ladder: 'rowFloor', ex: 'prone-w', tier: 0 },
  { ladder: 'shoulders', ex: 'pike-pushup', tier: 0 },
  { ladder: 'biceps', ex: 'doorframe-curl', tier: 1 },
  { ladder: 'legRaise', ex: 'bent-knee-raise', tier: 0 },
  { ladder: 'frontCore', ex: 'hollow-hold', tier: 1 },
  { ladder: 'quads', ex: 'split-squat', tier: 0 },
]
type Stage = 'install' | 'setup' | 'body' | 'intro' | 'test'

export function Onboarding({ data, day, update }: { data: AppData; day: string; update: (f: (d: AppData) => AppData) => void }) {
  const [stage, setStage] = useState<Stage>(isIOS && !isStandalone() ? 'install' : 'setup')
  const [i, setI] = useState(0)
  const [n, setN] = useState(0)
  const [note, setNote] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const s = data.settings
  const set = (p: Partial<Settings>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  const m = useMeasures(data, ['weight', 'bicepR', 'bicepL'])
  const list = tests(s)
  const go = (x: Stage) => { setStage(x); window.scrollTo(0, 0) }
  const finish = () => { update((d) => ({ ...d, onboarded: true, startDay: day })); window.scrollTo(0, 0) }
  const next = (result: number | null) => {
    const t = list[i]
    if (result !== null) update((d) => ({ ...d, ladders: { ...d.ladders, [t.ladder]: placeFromTest(t.ladder, t.tier, result, d.settings) } }))
    if (i + 1 === list.length) finish()
    else { setI(i + 1); setN(0); window.scrollTo(0, 0) }
  }
  const pick = async (f?: File) => {
    if (!f) return
    try { const b = readBackup(await f.text()); update(() => ({ ...b, onboarded: true })) } catch (e) { setNote((e as Error).message) }
  }

  return (
    <div className="full flex flex-col px-5" style={{ paddingTop: 'calc(28px + var(--top))', paddingBottom: 'calc(20px + var(--bottom))' }}>
      {stage === 'install' && (
        <>
          <h1 className="text-[42px]">Put this on your Home Screen first</h1>
          <p className="mb-6 mt-3 text-lg text-dim">The Home Screen app saves progress separately from Safari. Start there so you never lose a night.</p>
          <InstallGuide />
          <div className="mt-auto pt-8"><button type="button" className="btn-line" onClick={() => go('setup')}>Use it in Safari anyway</button></div>
        </>
      )}
      {stage === 'setup' && (
        <>
          <h1 className="text-[42px]">30 minutes a night, no gym</h1>
          <ExerciseFigure id="pushup" className="my-4 h-52" />
          <div className="space-y-5">
            <div><h3 className="mb-1">Do you have a heavy table to pull on?</h3><p className="mb-2 text-base text-dim">It must not tip or slide. No glass, folding legs or wheels.</p>
              <Choice label="Table" value={s.table ? 'y' : 'n'} onChange={(v) => set({ table: v === 'y' })} options={[{ id: 'y', label: 'Yes, it is solid' }, { id: 'n', label: 'No table' }]} /></div>
            <div><h3 className="mb-2">Units</h3><div className="space-y-2">
              <Choice label="Weight" value={s.weightUnit} onChange={(v) => set({ weightUnit: v })} options={[{ id: 'kg', label: 'kg' }, { id: 'lb', label: 'lb' }]} />
              <Choice label="Length" value={s.lengthUnit} onChange={(v) => set({ lengthUnit: v })} options={[{ id: 'cm', label: 'cm' }, { id: 'in', label: 'inches' }]} /></div></div>
          </div>
          <div className="mt-auto space-y-3 pt-8">
            <button type="button" className="btn-go" onClick={() => go('body')}>Continue</button>
            <button type="button" className="btn-line" onClick={() => file.current?.click()}>I have a backup</button>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Backup file" onChange={(e) => void pick(e.target.files?.[0])} />
            {note && <p role="alert" className="font-bold text-butter">{note}</p>}
          </div>
        </>
      )}
      {stage === 'body' && (
        <>
          <h1 className="text-[42px]">Your day one</h1>
          <p className="mb-6 mt-3 text-lg text-dim">Optional. A starting point makes your gains visible. Stored only on this phone.</p>
          <div className="space-y-4">{m.fields}<ArmGuide data={data} /></div>
          <div className="mt-auto pt-8"><button type="button" className="btn-go" onClick={() => { const v = m.read(); if (v) { update((d) => v.reduce((x, q) => addMeasurement(x, { ...q, at: Date.now(), day }), d)); go('intro') } }}>{m.any ? 'Save and continue' : 'Skip'}</button></div>
        </>
      )}
      {stage === 'intro' && (
        <>
          <h1 className="text-[42px]">Find your level</h1>
          <p className="mt-3 text-lg text-dim">Seven quick tests, about 10 minutes. Do as many clean reps as you can and stop when your form slips. Rest a minute between them.</p>
          <ExerciseFigure id="doorframe-curl" className="my-6 h-64" />
          <div className="mt-auto space-y-3 pt-6"><button type="button" className="btn-go" onClick={() => go('test')}>Start the tests</button>
            <button type="button" className="btn-line" onClick={finish}>Skip and start easy</button>
            <p className="text-center text-base text-dim">Starting easy is fine. The app moves you up as you log reps.</p></div>
        </>
      )}
      {stage === 'test' && (() => {
        const t = list[i], e = EX[t.ex], hold = e.mode === 'hold'
        return (
          <>
            <Bar value={i / list.length} label="Tests done" tone="bg-mint" />
            <ExerciseFigure key={t.ex} id={t.ex} readout className="mt-4 h-60" />
            <h1 className="mt-3">{e.name}</h1><p className="mt-1 text-dim">{e.setup}</p>
            <ul className="mt-3 space-y-1.5">{e.cues.map((c) => <li key={c} className="flex gap-3"><span className="mt-[9px] h-2 w-2 flex-none rounded-full bg-coral" />{c}</li>)}</ul>
            {e.safety && <p className="mt-3 rounded-2xl bg-panel p-4 text-base"><b className="text-butter">Safety. </b>{e.safety}</p>}
            <div className="mt-auto space-y-4 pt-6">
              <Stepper value={n} onChange={setN} max={hold ? 180 : 60} by={hold ? 5 : 1} unit={hold ? 'seconds held' : `clean reps${e.perSide ? ' on your weaker side' : ''}`} big />
              <button type="button" className="btn-go" onClick={() => next(n)}>{i + 1 === list.length ? 'Finish' : 'Save, next test'}</button>
              <button type="button" className="min-h-[48px] w-full font-bold text-dim" onClick={() => next(null)}>Skip this one</button>
            </div>
          </>
        )
      })()}
    </div>
  )
}
