import { useMemo, useState } from 'react'
import { ExerciseFigure } from '../animation/ExerciseFigure'
import { Bar, Sheet, niceDay } from '../components/ui'
import { EX } from '../data/exercises'
import { NIGHTS, type NightId } from '../data/weeklyPlan'
import { addDays, daysBetween } from '../engine/dates'
import { buildSession, isFirstWeek, nightFor } from '../engine/sessionBuilder'
import { isStale } from '../engine/session'
import { monthStats, streak } from '../engine/stats'
import type { AppData, SessionPlan, Step } from '../engine/types'
import { isIOS, isStandalone } from '../hooks/device'

const WASH: Record<string, string> = { strength: 'bg-coral', recovery: 'bg-mint' }

export function exName(ex: string, slot?: string) {
  return slot === 'rowUnderhand' && ex.includes('table') ? `${EX[ex].name}, palms facing you` : EX[ex].name
}

export function PlanList({ plan, onOpen }: { plan: SessionPlan; onOpen: (ex: string, step: 0 | 1 | 2) => void }) {
  const rows = useMemo(() => {
    const out: { key: string; title: string; items: { ex: string; name: string; text: string; step: 0 | 1 | 2 }[] }[] = []
    const moves = (phase: string, title: string) => {
      const m = plan.steps.filter((s): s is Extract<Step, { kind: 'move' }> => s.kind === 'move' && s.phase === phase)
      if (m.length) out.push({ key: phase, title, items: m.map((s) => ({ ex: s.ex, name: EX[s.ex].name, step: 0, text: s.seconds >= 60 ? `${Math.floor(s.seconds / 60)} min ${s.seconds % 60 ? `${s.seconds % 60}s` : ''}` : `${s.seconds}s` })) })
    }
    moves('warmup', 'Warm-up')
    const blocks = [...new Set(plan.steps.flatMap((s) => (s.kind === 'set' ? [s.block] : [])))]
    blocks.forEach((b, i) => {
      const sets = plan.steps.filter((s): s is Extract<Step, { kind: 'set' }> => s.kind === 'set' && s.block === b && s.round === 1)
      const n = sets[0].rounds
      out.push({ key: `b${b}`, title: `Superset ${'ABC'[i]}, ${n} ${n === 1 ? 'round' : 'rounds'}`, items: sets.map(({ slot }) => ({
        ex: slot.ex, name: exName(slot.ex, slot.slot), step: slot.tempoStep,
        text: `${slot.target} ${EX[slot.ex].mode === 'hold' ? 'seconds' : 'reps'}${EX[slot.ex].perSide ? ' each side' : ''}`,
      })) })
    })
    moves('cooldown', NIGHTS[plan.night].kind === 'recovery' ? 'Slow mobility' : 'Cool down')
    return out
  }, [plan])
  return (
    <div className="space-y-6">
      {rows.map((r) => (
        <section key={r.key}>
          <h3 className="mb-1 text-dim">{r.title}</h3>
          <ul>
            {r.items.map((i, k) => (
              <li key={k}>
                <button type="button" onClick={() => onOpen(i.ex, i.step)} className="flex min-h-[76px] w-full items-center gap-4 border-b border-line py-2 text-left">
                  <ExerciseFigure id={i.ex} still className="!w-20 h-16 flex-none" />
                  <span className="flex-1"><span className="block text-lg font-bold leading-tight">{i.name}</span><span className="text-dim">{i.text}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function Tonight({ data, day, onStart, onOpen, onBackup, onResume, onInstall, onFinish, onDiscard }: {
  data: AppData; day: string; onStart: (p: SessionPlan) => void; onOpen: (ex: string, step?: 0 | 1 | 2) => void
  onBackup: () => void; onResume: () => void; onInstall: () => void; onFinish: () => void; onDiscard: () => void
}) {
  const [swap, setSwap] = useState(false)
  const [picked, setPicked] = useState<NightId | null>(null)
  const done = data.sessions.find((s) => s.day === day)
  const night = picked ?? nightFor(data, day)
  const plan = useMemo(() => buildSession(data, day, night), [data, day, night])
  const n = NIGHTS[night]
  const m = monthStats(data, day)
  const run = streak(data, day)
  const lastBackup = data.lastBackup ?? (data.sessions[0]?.startedAt || Date.now())
  const backupDue = data.sessions.length >= 3 && Date.now() - lastBackup > 7 * 864e5
  const nextDay = addDays(day, 1)

  return (
    <div className="space-y-6">
      {isIOS && !isStandalone() && (
        <button type="button" onClick={onInstall} className="w-full rounded-2xl border-2 border-butter p-4 text-left">
          <b className="block text-butter">Open this from your Home Screen</b>
          <span>Safari and the Home Screen app keep separate progress. Tap for the steps.</span>
        </button>
      )}
      {data.active ? (
        <section className="rounded-[32px] bg-butter p-6 text-ink">
          <h1>Workout in progress</h1>
          <p className="mt-2 text-lg font-semibold">{NIGHTS[data.active.plan.night].name}, from {niceDay(data.active.plan.day)}. Every set is saved.</p>
          {isStale(data.active, Date.now()) ? (
            <div className="mt-5 space-y-3">
              {Object.keys(data.active.logs).length > 0 && <button type="button" onClick={onFinish} className="btn bg-ink text-cream">Save what I did</button>}
              <button type="button" onClick={onDiscard} className="btn border-2 border-ink">Delete it and start fresh</button>
            </div>
          ) : <button type="button" onClick={onResume} className="btn mt-5 bg-ink text-cream">Continue</button>}
        </section>
      ) : done && !picked ? (
        <section className="rounded-[32px] bg-mint p-6 text-ink">
          <h1>Done for tonight</h1>
          <p className="mt-2 text-lg font-semibold">{NIGHTS[done.night].name} took {Math.max(1, Math.round(done.seconds / 60))} min{done.sets.length ? ` and ${done.sets.length} ${done.sets.length === 1 ? 'set' : 'sets'}` : ''}. Tomorrow is {NIGHTS[nightFor(data, nextDay)].name.toLowerCase()}.</p>
        </section>
      ) : (
        <section className={`rounded-[32px] p-6 text-ink ${WASH[n.kind]}`}>
          <p className="text-lg font-bold">{niceDay(day, { weekday: 'long' })}</p>
          <h1 className="mt-1 text-[44px]">{n.name}</h1>
          <p className="mt-2 text-lg font-semibold">{n.focus}. About {Math.round(plan.estSeconds / 60)} min.</p>
          <button type="button" onClick={() => onStart(plan)} className="btn mt-5 min-h-[64px] bg-ink text-xl text-cream">Start workout</button>
        </section>
      )}

      {plan.deload && !done && <p className="rounded-2xl bg-panel p-4"><b>Lighter week.</b> Fewer sets, so your muscles and joints catch up. Level-ups resume next week.</p>}
      {isFirstWeek(data, day) && !plan.deload && n.kind === 'strength' && !done && <p className="rounded-2xl bg-panel p-4"><b>First week.</b> Fewer sets while your body gets used to it, so you wake up less sore.</p>}
      {plan.eased && !done && <p className="rounded-2xl bg-panel p-4"><b>Welcome back.</b> Targets are 20% lower for a week.</p>}

      <section className="card">
        <div className="mb-3 flex items-baseline justify-between"><h3>{niceDay(day, { month: 'long' })}</h3><span className="num text-dim"><b className="text-cream">{m.done.size}</b> of {m.planned} nights</span></div>
        <Bar value={m.pct} label="This month" tone="bg-mint" thick />
        {run > 1 && <p className="mt-3">{run} nights in a row</p>}
      </section>

      {backupDue && (
        <button type="button" onClick={onBackup} className="w-full rounded-2xl bg-panel p-4 text-left"><b className="block">Save a weekly backup</b><span className="text-dim">Your progress lives only on this phone.</span></button>
      )}

      {!data.active && (!done || picked) && <PlanList plan={plan} onOpen={onOpen} />}
      {!data.active && (
        <button type="button" className="btn-line" onClick={() => setSwap(true)}>{done ? 'Do an extra session' : 'Choose a different session'}</button>
      )}
      {swap && (
        <Sheet title="Choose a session" onClose={() => setSwap(false)}>
          <ul className="space-y-2">
            {data.settings.order.map((id, i) => {
              const last = [...data.sessions].reverse().find((s) => s.night === id)
              return (
                <li key={`${id}${i}`}><button type="button" onClick={() => { setPicked(id); setSwap(false); window.scrollTo(0, 0) }} className="w-full rounded-2xl bg-raised p-4 text-left">
                  <b className="block text-lg">{NIGHTS[id].name}</b>
                  <span className="text-dim">{NIGHTS[id].focus}. {last ? (daysBetween(last.day, day) === 0 ? 'Done tonight' : `Last done ${niceDay(last.day)}`) : 'Not done yet'}</span>
                </button></li>
              )
            })}
          </ul>
        </Sheet>
      )}
    </div>
  )
}
