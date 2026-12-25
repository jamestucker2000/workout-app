import { useState } from 'react'
import { ExerciseFigure, tempoText } from '../animation/ExerciseFigure'
import { Sheet } from '../components/ui'
import { EX, EXERCISES } from '../data/exercises'
import { LADDERS } from '../data/ladders'
import type { Muscle } from '../data/types'
import type { AppData } from '../engine/types'

const MUSCLE: Record<Muscle, string> = {
  chest: 'Chest', delts: 'Shoulders', rearDelts: 'Rear shoulders', traps: 'Upper back', lats: 'Lats', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', obliques: 'Side abs', lowerBack: 'Lower back', glutes: 'Glutes', quads: 'Quads', hams: 'Hamstrings', calves: 'Calves',
}
const FILTERS: { id: string; label: string; m: Muscle[] | null }[] = [
  { id: 'all', label: 'All', m: null }, { id: 'abs', label: 'Abs', m: ['abs', 'obliques'] }, { id: 'arms', label: 'Arms', m: ['biceps', 'triceps', 'forearms'] },
  { id: 'chest', label: 'Chest', m: ['chest'] }, { id: 'back', label: 'Back', m: ['lats', 'traps', 'rearDelts'] }, { id: 'shoulders', label: 'Shoulders', m: ['delts'] }, { id: 'legs', label: 'Legs', m: ['quads', 'hams', 'glutes', 'calves'] },
]

export function ExerciseSheet({ id, step = 0, onClose }: { id: string; step?: 0 | 1 | 2; onClose: () => void }) {
  const e = EX[id]
  const l = LADDERS.find((x) => x.tiers.includes(id))
  return (
    <Sheet title={e.name} onClose={onClose}>
      <ExerciseFigure id={id} tempoStep={step} readout className="h-[34vh] max-h-[320px] min-h-[200px]" />
      <p className="mt-3 font-bold">{tempoText(id, step)}</p>
      <p className="text-dim">{e.muscles.map((m) => MUSCLE[m]).join(', ')}{e.perSide ? '. Both sides.' : '.'}</p>
      <p className="mt-3">{e.setup}</p>
      <ul className="mt-3 space-y-2">{e.cues.map((c) => <li key={c} className="flex gap-3"><span className="mt-[9px] h-2 w-2 flex-none rounded-full bg-coral" />{c}</li>)}</ul>
      {e.safety && <p className="mt-4 rounded-2xl bg-raised p-4"><b className="text-butter">Safety. </b>{e.safety}</p>}
      {l && l.tiers.length > 1 && <div className="mt-5"><h3 className="mb-2">{l.name} ladder</h3><ol className="space-y-1">{l.tiers.map((t, i) => <li key={t} className={t === id ? 'font-bold text-coral' : 'text-dim'}>{i + 1}. {EX[t].name}</li>)}</ol></div>}
    </Sheet>
  )
}

export function Library({ onOpen }: { data: AppData; onOpen: (ex: string) => void }) {
  const [f, setF] = useState('all')
  const m = FILTERS.find((x) => x.id === f)!.m
  // Judge by the main muscles, so a push-up is not listed under abs
  const show = (muscles: Muscle[]) => !m || muscles.slice(0, f === 'abs' ? 1 : 2).some((x) => m.includes(x))
  const groups = [...LADDERS.map((l) => ({ name: l.name, ids: l.tiers })), { name: 'Warm-up and mobility', ids: EXERCISES.filter((e) => e.mode === 'timed').map((e) => e.id) }]
    .map((g) => ({ ...g, ids: g.ids.filter((id) => show(EX[id].muscles) && !(m && EX[id].mode === 'timed')) })).filter((g) => g.ids.length)
  return (
    <div className="space-y-6">
      <h1>Moves</h1>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter by muscle">
        {FILTERS.map((x) => <button key={x.id} type="button" aria-pressed={f === x.id} onClick={() => setF(x.id)} className={`min-h-[48px] flex-none rounded-2xl px-5 font-bold ${f === x.id ? 'bg-cream text-ink' : 'bg-raised'}`}>{x.label}</button>)}
      </div>
      {groups.map((g) => (
        <section key={g.name}><h2 className="mb-2">{g.name}</h2>
          <ul className="grid grid-cols-2 gap-3">{g.ids.map((id) => (
            <li key={id}><button type="button" onClick={() => onOpen(id)} className="flex h-full w-full flex-col rounded-3xl bg-panel p-3 text-left">
              <ExerciseFigure id={id} still className="h-28" /><span className="mt-2 font-bold leading-tight">{EX[id].name}</span></button></li>
          ))}</ul>
        </section>
      ))}
    </div>
  )
}
