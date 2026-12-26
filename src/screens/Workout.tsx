import { useEffect, useRef, useState } from 'react'
import { ExerciseFigure, tempoText } from '../animation/ExerciseFigure'
import { Bar, Sheet, Stepper, clock } from '../components/ui'
import { EX } from '../data/exercises'
import { SESSION_SECONDS, setSeconds } from '../engine/sessionBuilder'
import { advance, editLog, elapsed, endNow, hasEasier, isStale, logSet, pause, progressOf, reportPain, resume, stepElapsed, stepLength, unitWord } from '../engine/session'
import type { ActiveSession, AppData, Step } from '../engine/types'
import { cue, unlockAudio } from '../hooks/audio'
import { keepAwake } from '../hooks/wakeLock'
import { useNow } from '../hooks/useNow'
import { exName } from './Tonight'

type SetStep = Extract<Step, { kind: 'set' }>
const nextWork = (a: ActiveSession, from: number) => a.plan.steps.slice(from).find((s) => s.kind !== 'rest')

export function Workout({ data, active, onChange, onDiscard }: {
  data: AppData; active: ActiveSession; onChange: (f: (a: ActiveSession) => ActiveSession) => void; onDiscard: () => void
}) {
  const now = useNow(200)
  const [menu, setMenu] = useState<'none' | 'menu' | 'discard'>(active.pausedAt ? 'menu' : 'none')
  const [flash, setFlash] = useState(0)
  const { sound } = data.settings
  const step = active.plan.steps[active.idx]
  const paused = !!active.pausedAt
  const spent = elapsed(active, now)
  const inStep = stepElapsed(active, now)
  const length = stepLength(active, step)
  const left = length - inStep
  const timed = step.kind !== 'set'

  // Coming back after a reload: sound needs a tap before it can play
  useEffect(() => {
    const wake = () => { unlockAudio(data.settings.overrideSilent); if (data.settings.keepAwake) keepAwake(true) }
    document.addEventListener('pointerdown', wake, { once: true })
    return () => { document.removeEventListener('pointerdown', wake); keepAwake(false) }
  }, [data.settings.overrideSilent, data.settings.keepAwake])

  // Rests and warm-up moves end themselves
  const fired = useRef('')
  useEffect(() => {
    if (!timed || paused || isStale(active, Date.now())) return
    const key = `${active.idx}`
    if (left <= 0 && fired.current !== key) {
      fired.current = key
      cue('go', sound); setFlash((n) => n + 1)
      onChange((a) => (a.idx === active.idx ? advance(a, Date.now()) : a))
    }
  }, [timed, paused, left, active, sound, onChange])
  const sec = Math.ceil(left)
  useEffect(() => { if (timed && !paused && sec > 0 && sec <= 3) cue('tick', sound) }, [sec, timed, paused, sound])

  const done = progressOf(active)
  const over = spent > SESSION_SECONDS
  const next = nextWork(active, active.idx + 1)
  const go = () => onChange((a) => advance(a, Date.now()))

  return (
    <div className="pane flex flex-col bg-ink" style={{ paddingTop: 'var(--top)' }}>
      {flash > 0 && <div key={flash} className="flash pane pointer-events-none z-40 bg-butter" aria-hidden="true" />}
      <header className="px-5 pb-2 pt-3">
        <div className="mb-2 flex items-center justify-between">
          <span className={`num text-3xl font-extrabold ${over ? 'text-butter' : ''}`} role="timer" aria-label="Session time left">{over ? `+${clock(spent - SESSION_SECONDS)}` : clock(SESSION_SECONDS - spent)}</span>
          <span className="num font-bold text-dim">{Math.round(done * 100)}% done</span>
          <button type="button" className="min-h-[48px] rounded-2xl bg-raised px-5 font-bold" onClick={() => { onChange((a) => pause(a, Date.now())); setMenu('menu') }}>Pause</button>
        </div>
        <Bar value={done} label="Workout progress" tone="bg-mint" />
      </header>

      {step.kind === 'move' && (
        <MoveView step={step} left={left} paused={paused} onSkip={go} next={next} />
      )}
      {step.kind === 'set' && (
        <SetView key={`${active.idx}-${step.slot.ex}`} step={step} active={active} now={now} sound={sound} paused={paused} onFlash={() => setFlash((n) => n + 1)}
          onDone={(reps) => { cue('done', sound); onChange((a) => logSet(a, reps, Date.now())) }} onSkip={go} onPain={() => onChange((a) => reportPain(a, Date.now()))} />
      )}
      {step.kind === 'rest' && (
        <RestView active={active} step={step} left={left} total={length} next={next} paused={paused} onSkip={go}
          onMore={() => onChange((a) => ({ ...a, extraRest: a.extraRest + 15 }))} onEdit={(i, n) => onChange((a) => editLog(a, i, n))} />
      )}

      {menu !== 'none' && (
        <Sheet title={menu === 'menu' ? 'Paused' : 'Delete this workout?'} onClose={() => { setMenu('none'); onChange((a) => resume(a, Date.now())) }}>
          {menu === 'menu' ? (
            <div className="space-y-3">
              <button type="button" className="btn-go" onClick={() => { unlockAudio(data.settings.overrideSilent); setMenu('none'); onChange((a) => resume(a, Date.now())) }}>Keep going</button>
              {Object.keys(active.logs).length > 0 || active.plan.steps[0].kind === 'move' && active.idx > 0
                ? <button type="button" className="btn-soft" onClick={() => onChange((a) => endNow(resume(a, Date.now())))}>Finish here and save</button> : null}
              <button type="button" className="btn-line" onClick={() => setMenu('discard')}>Delete this workout</button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-dim">Tonight's sets will not be saved.</p>
              <button type="button" className="btn-soft" onClick={onDiscard}>Delete it</button>
              <button type="button" className="btn-go" onClick={() => setMenu('menu')}>Go back</button>
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}

const Foot = ({ children }: { children: React.ReactNode }) => (
  <footer className="space-y-3 px-5 pt-3" style={{ paddingBottom: 'calc(16px + var(--bottom))' }}>{children}</footer>
)
const FIG = 'h-[30vh] max-h-[300px] [@media(max-height:620px)]:h-[20vh]'

function Cues({ id }: { id: string }) {
  return <ul className="mt-3 space-y-1.5">{EX[id].cues.map((c) => <li key={c} className="flex gap-3"><span className="mt-[9px] h-2 w-2 flex-none rounded-full bg-coral" />{c}</li>)}</ul>
}

function MoveView({ step, left, paused, onSkip, next }: { step: Extract<Step, { kind: 'move' }>; left: number; paused: boolean; onSkip: () => void; next?: Step }) {
  const e = EX[step.ex]
  return (
    <>
      <main className="flex-1 overflow-y-auto px-5">
        <ExerciseFigure id={step.ex} className={FIG} readout paused={paused} />
        <div className="mt-3 flex items-end justify-between gap-4">
          <div><p className="font-bold text-mint">{step.phase === 'warmup' ? 'Warm-up' : 'Slow down'}</p><h1>{e.name}</h1></div>
          <span className="num text-5xl font-extrabold">{clock(left)}</span>
        </div>
        <p className="mt-2 text-dim">{e.setup}</p>
        <Cues id={step.ex} />
      </main>
      <Foot>
        <button type="button" className="btn-soft" onClick={onSkip}>{next ? `Next: ${workName(next)}` : 'Finish'}</button>
      </Foot>
    </>
  )
}
const workName = (s: Step) => (s.kind === 'set' ? EX[s.slot.ex].name : s.kind === 'move' ? EX[s.ex].name : '')

function SetView({ step, active, now, onDone, onSkip, onPain, sound, paused, onFlash }: {
  step: SetStep; active: ActiveSession; now: number; onDone: (n: number) => void; onSkip: () => void; onPain: () => void; sound: boolean; paused: boolean; onFlash: () => void
}) {
  const { slot } = step
  const e = EX[slot.ex]
  const hold = e.mode === 'hold'
  const [n, setN] = useState(slot.target)
  const [help, setHelp] = useState(false)
  const unit = `${unitWord(slot.ex)}${e.perSide ? ' each side' : ''}`

  return (
    <>
      <main className="flex-1 overflow-y-auto px-5">
        <ExerciseFigure id={slot.ex} tempoStep={slot.tempoStep} className={FIG} readout paused={paused} />
        <div className="mt-3 flex items-center justify-between font-bold text-dim">
          <span>Superset {'ABC'[step.block]}, round {step.round} of {step.rounds}</span>
          <button type="button" className="min-h-[44px] px-2 text-cream underline decoration-line decoration-2 underline-offset-4" onClick={() => setHelp(true)}>Problem?</button>
        </div>
        <h1>{exName(slot.ex, slot.slot)}</h1>
        {slot.isFallback && <p className="mt-1 font-bold text-butter">Easier version for the rest of tonight.</p>}
        <p className="mt-1.5 text-dim">{tempoText(slot.ex, slot.tempoStep)}</p>
        {hold && <HoldTimer seconds={slot.target} perSide={!!e.perSide} at={stepElapsed(active, now)} sound={sound} paused={paused} onFlash={onFlash} />}
        <p className="mt-2 font-bold text-mint">{hold ? 'Stop when your form starts to slip.' : 'Stop with 2 good reps left. Never grind.'}</p>
        <Cues id={slot.ex} />
        {e.safety && <p className="mt-3 rounded-2xl bg-panel p-4 text-base"><b className="text-butter">Safety. </b>{e.safety}</p>}
        <p className="mt-3 pb-2 text-base text-dim">{e.setup}</p>
      </main>
      <Foot>
        <Stepper value={n} onChange={setN} min={0} max={hold ? 180 : 60} by={hold ? 5 : 1} unit={unit} big />
        <button type="button" className="btn-go min-h-[68px] text-2xl" onClick={() => onDone(n)}>Done</button>
      </Foot>
      {help && (
        <Sheet title="What's wrong?" onClose={() => setHelp(false)}>
          <div className="space-y-3">
            <button type="button" className="btn-soft" onClick={() => { setHelp(false); onPain() }}>{hasEasier(active) ? 'It hurts: use an easier version' : 'It hurts: drop this move tonight'}</button>
            <button type="button" className="btn-soft" onClick={() => { setHelp(false); onSkip() }}>Skip this set</button>
            <p className="text-dim">Muscle burn is fine. Sharp joint pain, chest pain or dizziness is not: stop and get medical advice.</p>
          </div>
        </Sheet>
      )}
    </>
  )
}

/** Five seconds to get in position, then the hold. Two-sided holds change over in the middle. */
function HoldTimer({ seconds, perSide, at, sound, paused, onFlash }: { seconds: number; perSide: boolean; at: number; sound: boolean; paused: boolean; onFlash: () => void }) {
  const READY = 5
  const parts = perSide ? [['Get ready', READY], ['First side', seconds], ['Change sides', READY], ['Second side', seconds]] : [['Get ready', READY], ['Hold', seconds]]
  let t = at, i = 0
  while (i < parts.length && t >= (parts[i][1] as number)) { t -= parts[i][1] as number; i++ }
  const seen = useRef(i)
  useEffect(() => { if (i > seen.current && !paused) { cue('go', sound); onFlash() } seen.current = i }, [i, sound, paused, onFlash])
  const done = i >= parts.length
  const active = !done && parts[i][1] === seconds
  return (
    <div className={`mt-3 flex items-center justify-between rounded-2xl px-5 py-3 text-xl font-bold ${done ? 'bg-mint text-ink' : active ? 'bg-coral text-ink' : 'bg-raised'}`} role="timer">
      <span>{done ? 'Target reached' : parts[i][0]}</span>
      <span className="num text-4xl font-extrabold">{done ? `+${Math.floor(t)}` : Math.ceil((parts[i][1] as number) - t)}</span>
    </div>
  )
}

function RestView({ active, step, left, total, next, onSkip, onMore, onEdit, paused }: {
  active: ActiveSession; step: Extract<Step, { kind: 'rest' }>; left: number; total: number; next?: Step; paused: boolean
  onSkip: () => void; onMore: () => void; onEdit: (i: number, n: number) => void
}) {
  const i = active.idx - 1
  const log = active.logs[i]
  const R = 74, C = 2 * Math.PI * R
  const ex = next?.kind === 'set' ? next.slot.ex : next?.kind === 'move' ? next.ex : null
  return (
    <>
      <main className="flex flex-1 flex-col overflow-y-auto px-5">
        <div className="flex items-center gap-5 py-3">
          <div className="relative h-40 w-40 flex-none">
            <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="80" cy="80" r={R} fill="none" stroke="#272e3a" strokeWidth="12" />
              <circle cx="80" cy="80" r={R} fill="none" stroke="#edc77f" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, left / total)))} />
            </svg>
            <span className="num absolute inset-0 flex items-center justify-center text-6xl font-extrabold" role="timer" aria-label="Rest left">{Math.max(0, Math.ceil(left))}</span>
          </div>
          <div><h1>{step.long ? 'Rest' : 'Get in position'}</h1><p className="mt-1 text-dim">{step.long ? 'Breathe slowly through your nose.' : 'Take your time. Add 15 seconds if you need it.'}</p></div>
        </div>
        {log && step.long && (
          <div className="card mb-3 !p-4">
            <p className="mb-2 text-base text-dim">You logged, {EX[log.ex].name}</p>
            <Stepper value={log.reps} onChange={(n) => onEdit(i, n)} max={EX[log.ex].mode === 'hold' ? 180 : 60} unit={unitWord(log.ex)} />
          </div>
        )}
        {next && ex && (
          <div className="flex-1">
            <p className="font-bold text-dim">Next</p>
            <h2>{next.kind === 'set' ? exName(ex, next.slot.slot) : EX[ex].name}</h2>
            {next.kind === 'set' && <p className="text-dim">{next.slot.target} {unitWord(ex)}{EX[ex].perSide ? ' each side' : ''}, about {Math.max(5, Math.round(setSeconds(next.slot) / 5) * 5)}s</p>}
            <ExerciseFigure id={ex} className="mt-1 h-[22vh] max-h-[220px] min-h-[130px]" paused={paused} />
          </div>
        )}
        {active.trimmed > 0 && <p className="pb-2 text-base text-dim">Shortened by {active.trimmed} {active.trimmed === 1 ? 'round' : 'rounds'} to finish on time.</p>}
      </main>
      <Foot>
        <div className="flex gap-3">
          <button type="button" className="btn-soft" onClick={onMore}>+15s</button>
          <button type="button" className="btn-go" onClick={onSkip}>{step.long ? 'Skip rest' : 'I\'m ready'}</button>
        </div>
      </Foot>
    </>
  )
}
