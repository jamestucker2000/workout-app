import { useMemo, useState } from 'react'
import { ArmGuide, useMeasures } from '../components/MeasureForm'
import { Bar, Choice, clock, niceDay } from '../components/ui'
import { EX } from '../data/exercises'
import { LADDER } from '../data/ladders'
import type { LadderId } from '../data/types'
import { NIGHTS } from '../data/weeklyPlan'
import { addMeasurement, armDue, waistDue } from '../engine/body'
import { finishSession } from '../engine/progression'
import { elapsed, toLog, topped } from '../engine/session'
import { monthStats } from '../engine/stats'
import type { ActiveSession, AppData, Change, Effort, MetricKind } from '../engine/types'

export const changeText = (c: Change) => ({
  up: `New move unlocked: ${EX[c.ex].name}`, down: `Back to ${EX[c.ex].name} to rebuild`,
  tempo: `${EX[c.ex].name}: now with a slower tempo`, load: 'Backpack curl: add a book or a bottle',
}[c.kind])

/** Total reps (or seconds) for one ladder, against the last time it was trained on the same move. */
function compare(d: AppData, a: ActiveSession) {
  const out: { ladder: LadderId; ex: string; now: number; before: number | null }[] = []
  for (const l of Object.values(a.logs)) {
    if (l.fallback) continue
    const row = out.find((o) => o.ladder === l.ladder)
    if (row) row.now = Math.max(row.now, l.reps)
    else {
      const prev = [...d.sessions].reverse().find((s) => s.sets.some((x) => x.ladder === l.ladder && x.ex === l.ex && !x.fallback))
      out.push({ ladder: l.ladder, ex: l.ex, now: l.reps, before: prev ? Math.max(...prev.sets.filter((x) => x.ex === l.ex).map((x) => x.reps)) : null })
    }
  }
  return out
}

export function Summary({ data, active, onSave }: { data: AppData; active: ActiveSession; onSave: (f: (d: AppData) => AppData) => void }) {
  // Frozen when the screen opens, so time spent here is not counted
  const [seconds] = useState(() => elapsed(active, active.stepStartedAt > active.startedAt && Date.now() - active.stepStartedAt > 600_000 ? active.stepStartedAt : Date.now()))
  const night = NIGHTS[active.plan.night]
  const strength = night.kind === 'strength'
  const { day } = active.plan
  const top = useMemo(() => topped(active), [active])
  const [effort, setEffort] = useState<Effort>()
  const [unclean, setUnclean] = useState<LadderId[]>([])
  const rows = useMemo(() => compare(data, active), [data, active])
  const askArm = !strength && armDue(data, day)
  const [showArm, setShowArm] = useState(false)
  const kinds: MetricKind[] = ['weight', ...(askArm || showArm ? (['bicepR', 'bicepL'] as const) : []), ...(!strength && waistDue(data, day) ? (['waist'] as const) : [])]
  const m = useMeasures(data, kinds)

  const log = toLog(active, { seconds, effort, unclean })
  const preview = finishSession(data, log)
  const changes = preview.sessions[preview.sessions.length - 1].changes
  const month = monthStats(preview, day)

  const save = () => {
    const values = m.read()
    if (!values) { document.querySelector('[role=alert]')?.scrollIntoView({ block: 'center' }); return }
    onSave((d) => values.reduce((x, v) => addMeasurement(x, { ...v, at: Date.now(), day }), finishSession(d, log)))
  }

  return (
    <div className="full px-5" style={{ paddingTop: 'calc(24px + var(--top))', paddingBottom: 'calc(24px + var(--bottom))' }}>
      <section className="pop rounded-[32px] bg-mint p-6 text-ink">
        <h1 className="text-[44px]">{strength ? 'Strong work' : 'Well recovered'}</h1>
        <div className="mt-4 flex gap-8">
          <div><span className="num block text-4xl font-extrabold">{clock(seconds)}</span><span className="font-semibold">minutes</span></div>
          {strength && <div><span className="num block text-4xl font-extrabold">{log.sets.length}</span><span className="font-semibold">sets</span></div>}
          <div><span className="num block text-4xl font-extrabold">{month.done.size}</span><span className="font-semibold">nights in {niceDay(day, { month: 'long' })}</span></div>
        </div>
        <div className="mt-5"><Bar value={month.pct} label="This month" tone="bg-ink" /></div>
      </section>

      <div className="mt-6 space-y-6">
        {changes.map((c) => (
          <p key={c.ladder} className={`pop rounded-2xl p-4 text-lg font-bold ${c.kind === 'down' ? 'bg-panel' : 'bg-coral text-ink'}`}>{changeText(c)}</p>
        ))}

        {top.length > 0 && !log.deload && !log.eased && (
          <section className="card">
            <h3>Top of the range. Was it clean?</h3>
            <p className="mb-3 text-base text-dim">Full range and slow lowering on every set. Two clean sessions in a row unlock the next move.</p>
            <div className="space-y-3">
              {top.map((t) => (
                <div key={t.ladder}><p className="mb-1 font-bold">{EX[t.ex].name}</p>
                  <Choice label={`${EX[t.ex].name} clean`} value={unclean.includes(t.ladder) ? 'no' : 'yes'} options={[{ id: 'yes', label: 'Clean' }, { id: 'no', label: 'Got sloppy' }]}
                    onChange={(v) => setUnclean(v === 'no' ? [...unclean, t.ladder] : unclean.filter((x) => x !== t.ladder))} /></div>
              ))}
            </div>
          </section>
        )}

        {strength && log.sets.length > 0 && (
          <section className="card">
            <h3 className="mb-3">Reps left in the tank on most sets?</h3>
            <p className="-mt-2 mb-3 text-base text-dim">Aim for 2. If you had none left, your targets stay the same next time.</p>
            <Choice label="Effort" value={effort} onChange={setEffort} options={[{ id: 'max', label: 'None' }, { id: 'good', label: '1 or 2' }, { id: 'easy', label: '3 or more' }]} />
          </section>
        )}

        <section className="card space-y-4">
          <div><h3>Track your body</h3><p className="text-base text-dim">Optional. Leave blank to skip.</p></div>
          {m.fields}
          {(askArm || showArm) ? <ArmGuide data={preview} />
            : strength ? <button type="button" className="min-h-[48px] text-left font-bold underline decoration-line decoration-2 underline-offset-4" onClick={() => setShowArm(true)}>Add biceps now (best on Sundays)</button>
              : <button type="button" className="min-h-[48px] text-left font-bold underline decoration-line decoration-2 underline-offset-4" onClick={() => setShowArm(true)}>Add biceps</button>}
        </section>

        {rows.length > 0 && (
          <section>
            <h3 className="mb-1">Best set tonight</h3>
            <ul>
              {rows.map((r) => (
                <li key={r.ladder} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                  <span><span className="block font-bold">{EX[r.ex].name}</span><span className="text-base text-dim">{LADDER[r.ladder].name}</span></span>
                  <span className="num whitespace-nowrap text-right"><b className="text-xl">{r.now}{EX[r.ex].mode === 'hold' ? 's' : ''}</b>
                    <span className="block text-base text-dim">{r.before === null ? 'First time' : r.now === r.before ? 'Same as last' : `${r.now > r.before ? '+' : '−'}${Math.abs(r.now - r.before)} on last`}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <button type="button" className="btn-go min-h-[64px] text-xl" onClick={save}>Save and finish</button>
      </div>
    </div>
  )
}
