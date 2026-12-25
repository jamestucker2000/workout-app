import { useRef, useState } from 'react'
import { AlertGuide, InstallGuide, ScreenGuide } from '../components/Guides'
import { Choice, Sheet, Toggle, niceDay } from '../components/ui'
import { NIGHTS, type NightId } from '../data/weeklyPlan'
import type { AppData, Settings as S } from '../engine/types'
import { cue, unlockAudio } from '../hooks/audio'
import { readBackup, shareBackup } from '../storage/backup'
import { freshData } from '../storage/store'

export type SettingsSheet = 'alert' | 'install' | 'screen' | 'reset' | 'import' | null
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function Settings({ data, day, update, sheet, setSheet }: { data: AppData; day: string; update: (f: (d: AppData) => AppData) => void; sheet: SettingsSheet; setSheet: (s: SettingsSheet) => void }) {
  const s = data.settings
  const set = (p: Partial<S>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  const file = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const [incoming, setIncoming] = useState<AppData | null>(null)
  const backup = async () => {
    const r = await shareBackup(data, day)
    if (r === 'cancelled') return
    update((d) => ({ ...d, lastBackup: Date.now() }))
    setNote(r === 'shared' ? 'Backup shared. Saving it to Files keeps it safe.' : 'Backup downloaded.')
  }
  const pick = async (f?: File) => {
    if (!f) return
    try { setIncoming(readBackup(await f.text())); setSheet('import') } catch (e) { setNote((e as Error).message) }
    if (file.current) file.current.value = ''
  }
  // Swapping keeps every session in the week exactly once
  const swap = (i: number, id: NightId) => { const o = [...s.order], j = o.indexOf(id); [o[i], o[j]] = [o[j], o[i]]; set({ order: o }) }
  const Row = ({ title, note: n, to }: { title: string; note: string; to: SettingsSheet }) => (
    <button type="button" onClick={() => setSheet(to)} className="flex min-h-[64px] w-full items-center justify-between gap-3 py-2 text-left"><span><b className="block">{title}</b><span className="text-base text-dim">{n}</span></span><span className="text-2xl text-dim" aria-hidden="true">›</span></button>
  )
  return (
    <div className="space-y-6">
      <h1>Settings</h1>
      <section className="card divide-y divide-line !py-2">
        <Row title="10 PM alert" note="Reminder or one-tap automation" to="alert" />
        <Row title="Add to Home Screen" note="Full screen and offline" to="install" />
        <Row title="Keep the screen on" note="If your phone dims mid-workout" to="screen" />
      </section>

      <section className="card space-y-3">
        <h2>Backup</h2>
        <p className="text-dim">Your workouts and measurements stay on this phone. Save a copy to Files or iCloud now and then. {data.lastBackup ? `Last saved ${new Date(data.lastBackup).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}.` : 'Not saved yet.'}</p>
        <button type="button" className="btn-go" onClick={backup}>Save a backup</button>
        <button type="button" className="btn-line" onClick={() => file.current?.click()}>Restore a backup</button>
        <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Backup file" onChange={(e) => void pick(e.target.files?.[0])} />
        {note && <p role="status" className="font-bold text-butter">{note}</p>}
      </section>

      <section className="card divide-y divide-line !py-3">
        <h2 className="pb-2">Equipment</h2>
        <Toggle on={s.table} onChange={(b) => set({ table: b })} title="Sturdy table for rows" note="Must be heavy and unable to tip. Off uses floor pulls, which build less back." />
        <Toggle on={s.backpack} onChange={(b) => set({ backpack: b })} title="Backpack curls" note="Swaps in a loaded backpack for biceps. The best free upgrade for arm size." />
        <Toggle on={s.handstands} onChange={(b) => set({ handstands: b })} title="Wall handstand moves" note="Advanced shoulder tiers. Leave off until you are confident upside down." />
      </section>

      <section className="card divide-y divide-line !py-3">
        <h2 className="pb-2">Sound and screen</h2>
        <Toggle on={s.sound} onChange={(b) => set({ sound: b })} title="Timer beeps" />
        <Toggle on={s.overrideSilent} onChange={(b) => set({ overrideSilent: b })} title="Beep in silent mode" note="May pause your music." />
        <Toggle on={s.keepAwake} onChange={(b) => set({ keepAwake: b })} title="Keep screen on in workouts" note="Turn off if it pauses your music." />
        <div className="pt-3"><button type="button" className="btn-soft" onClick={() => { unlockAudio(s.overrideSilent); cue('go') }}>Test the beep</button></div>
      </section>

      <section className="card space-y-4">
        <h2>Units</h2>
        <Choice label="Weight" value={s.weightUnit} onChange={(v) => set({ weightUnit: v })} options={[{ id: 'kg', label: 'Kilograms' }, { id: 'lb', label: 'Pounds' }]} />
        <Choice label="Length" value={s.lengthUnit} onChange={(v) => set({ lengthUnit: v })} options={[{ id: 'cm', label: 'Centimetres' }, { id: 'in', label: 'Inches' }]} />
      </section>

      <section className="card">
        <h2>Your week</h2>
        <p className="mb-3 text-dim">Changing one day swaps it with another. Keep Legs on a day you walk less.</p>
        <ul className="space-y-2">{DAYS.map((d, i) => (
          <li key={d}><label className="flex items-center gap-3"><span className="w-24 flex-none font-bold">{d}</span>
            <select className="field flex-1" value={s.order[i]} onChange={(e) => swap(i, e.target.value as NightId)}>
              {s.order.map((id) => id).sort().map((id) => <option key={id} value={id}>{NIGHTS[id].name}{id === 'recoveryA' ? ', hips' : id === 'recoveryB' ? ', full' : ''}</option>)}
            </select></label></li>
        ))}</ul>
      </section>

      <button type="button" className="btn-line" onClick={() => setSheet('reset')}>Delete all data</button>
      <p className="pb-2 text-base text-dim">General fitness guidance, not medical advice. Stop if you feel sharp joint pain, chest pain or dizziness, and see a professional.</p>

      {sheet === 'alert' && <Sheet title="Your 10 PM alert" onClose={() => setSheet(null)}><AlertGuide /></Sheet>}
      {sheet === 'install' && <Sheet title="Add to Home Screen" onClose={() => setSheet(null)}><InstallGuide /></Sheet>}
      {sheet === 'screen' && <Sheet title="Keep the screen on" onClose={() => setSheet(null)}><ScreenGuide /></Sheet>}
      {sheet === 'import' && incoming && (
        <Sheet title="Restore this backup?" onClose={() => setSheet(null)}>
          <p>It has {incoming.sessions.length} sessions and {incoming.measurements.length} measurements{incoming.sessions.length ? `, up to ${niceDay(incoming.sessions[incoming.sessions.length - 1].day)}` : ''}.</p>
          <p className="mb-4 mt-2 font-bold text-butter">It replaces the {data.sessions.length} sessions on this phone now.</p>
          <button type="button" className="btn-go" onClick={() => { update(() => ({ ...incoming, onboarded: true })); setNote('Backup restored.'); setSheet(null) }}>Restore</button>
        </Sheet>
      )}
      {sheet === 'reset' && (
        <Sheet title="Delete all data?" onClose={() => setSheet(null)}>
          <p className="mb-4">This removes {data.sessions.length} sessions and {data.measurements.length} measurements for good. Save a backup first if you might want them.</p>
          <div className="space-y-3"><button type="button" className="btn-go" onClick={() => setSheet(null)}>Keep my data</button>
            <button type="button" className="btn-line" onClick={() => { setSheet(null); update(() => freshData(day)) }}>Delete everything</button></div>
        </Sheet>
      )}
    </div>
  )
}
