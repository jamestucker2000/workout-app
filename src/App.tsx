import { useCallback, useEffect, useState } from 'react'
import { trainingDay } from './engine/dates'
import { begin, endNow, isOver, isStale } from './engine/session'
import type { ActiveSession, SessionPlan } from './engine/types'
import { cue, unlockAudio } from './hooks/audio'
import { keepAwake } from './hooks/wakeLock'
import { useNow } from './hooks/useNow'
import { ExerciseSheet, Library } from './screens/Library'
import { Onboarding } from './screens/Onboarding'
import { Progress } from './screens/Progress'
import { Settings, type SettingsSheet } from './screens/Settings'
import { Summary } from './screens/Summary'
import { Tonight } from './screens/Tonight'
import { Workout } from './screens/Workout'
import { useStore } from './storage/useStore'

type Tab = 'tonight' | 'progress' | 'moves' | 'settings'
const ICON: Record<Tab, string> = {
  tonight: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z', progress: 'M5 20v-7M12 20V5M19 20v-11',
  moves: 'M3 10v4M6.5 7v10M17.5 7v10M21 10v4M6.5 12h11', settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
}
const TABS: [Tab, string][] = [['tonight', 'Tonight'], ['progress', 'Progress'], ['moves', 'Moves'], ['settings', 'Settings']]

export default function App() {
  const { data, update, saveFailed, recovered } = useStore()
  const day = trainingDay(new Date(useNow(30_000)))
  const [tab, setTab] = useState<Tab>('tonight')
  // ?session=tonight goes straight back into a workout that is under way
  const [live, setLive] = useState(() => !!data.active && !isStale(data.active, Date.now()) && new URLSearchParams(location.search).get('session') === 'tonight')
  const [open, setOpen] = useState<{ ex: string; step: 0 | 1 | 2 } | null>(null)
  const [sheet, setSheet] = useState<SettingsSheet>(null)
  const active = data.active

  const change = useCallback((f: (a: ActiveSession) => ActiveSession) => update((d) => (d.active ? { ...d, active: f(d.active) } : d)), [update])
  const show = useCallback((ex: string, step: 0 | 1 | 2 = 0) => setOpen({ ex, step }), [])
  const wakeUp = () => { unlockAudio(data.settings.overrideSilent); if (data.settings.keepAwake) keepAwake(true) }
  const start = (plan: SessionPlan) => { wakeUp(); update((d) => ({ ...d, active: begin(plan, Date.now()) })); setLive(true) }
  const go = (t: Tab) => { setTab(t); setOpen(null); setSheet(null); window.scrollTo(0, 0) }
  const over = !!active && isOver(active)
  useEffect(() => { if (over && live) { keepAwake(false); cue('finish', data.settings.sound); window.scrollTo(0, 0) } }, [over, live, data.settings.sound])

  if (!data.onboarded) return <Onboarding data={data} day={day} update={update} />
  if (active && over) return <Summary data={data} active={active} onSave={(f) => { update(f); setLive(false); go('tonight') }} />
  // Left open for hours: Tonight offers to save or delete it
  if (active && live && !isStale(active, Date.now())) return <Workout data={data} active={active} onChange={change} onDiscard={() => { update((d) => ({ ...d, active: undefined })); setLive(false) }} />

  return (
    <>
      <main className="full px-5" style={{ paddingTop: 'calc(20px + var(--top))', paddingBottom: 'calc(104px + var(--bottom))' }}>
        {saveFailed && <p role="alert" className="mb-4 rounded-2xl bg-butter p-4 font-bold text-ink">Your phone is not letting the app save. Turn off Private Browsing or free up storage, then save a backup in Settings.</p>}
        {recovered && !data.sessions.length && <p role="alert" className="mb-4 rounded-2xl bg-butter p-4 font-bold text-ink">Saved data could not be read, so the app started fresh. Restore your last backup in Settings.</p>}
        {tab === 'tonight' && <Tonight data={data} day={day} onStart={start} onOpen={show} onResume={() => { wakeUp(); setLive(true) }} onFinish={() => change(endNow)} onDiscard={() => update((d) => ({ ...d, active: undefined }))} onBackup={() => go('settings')} onInstall={() => { go('settings'); setSheet('install') }} />}
        {tab === 'progress' && <Progress data={data} day={day} update={update} onOpen={show} />}
        {tab === 'moves' && <Library data={data} onOpen={show} />}
        {tab === 'settings' && <Settings data={data} day={day} update={update} sheet={sheet} setSheet={setSheet} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-ink" style={{ paddingBottom: 'var(--bottom)' }} aria-label="Main">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)} className={`flex min-h-[68px] flex-1 flex-col items-center justify-center gap-1 text-[15px] font-bold ${tab === id ? 'text-coral' : 'text-dim'}`}>
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[id]} /></svg>{label}
          </button>
        ))}
      </nav>
      {open && <ExerciseSheet id={open.ex} step={open.step} onClose={() => setOpen(null)} />}
    </>
  )
}
