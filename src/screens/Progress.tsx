import { useState } from 'react'
import { LineChart } from '../components/LineChart'
import { ArmGuide, METRIC_NAME, isArm, parseMeasure, useMeasures } from '../components/MeasureForm'
import { Bar, Choice, Sheet, niceDay } from '../components/ui'
import { EX } from '../data/exercises'
import { LADDERS, rangeFor } from '../data/ladders'
import { MILESTONES, PHASES } from '../data/milestones'
import type { LadderId } from '../data/types'
import { NIGHTS } from '../data/weeklyPlan'
import { addMeasurement, series, toUnit, totalChange, unitOf, weeklyAverage, type Point } from '../engine/body'
import { addDays, daysInMonth } from '../engine/dates'
import { currentEx, maxTier } from '../engine/progression'
import { bestStreak, monthStats, streak } from '../engine/stats'
import type { AppData, Measurement, MetricKind } from '../engine/types'
import { changeText } from './Summary'

type Tab = 'habit' | 'moves' | 'body'
type Update = (f: (d: AppData) => AppData) => void

export function Progress({ data, day, update, onOpen }: { data: AppData; day: string; update: Update; onOpen: (ex: string, step?: 0 | 1 | 2) => void }) {
  const [tab, setTab] = useState<Tab>('habit')
  return (
    <div className="space-y-6">
      <h1>Progress</h1>
      <Choice label="View" value={tab} onChange={setTab} options={[{ id: 'habit', label: 'Nights' }, { id: 'moves', label: 'Strength' }, { id: 'body', label: 'Body' }]} />
      {tab === 'habit' && <Habit data={data} day={day} />}
      {tab === 'moves' && <Moves data={data} onOpen={onOpen} />}
      {tab === 'body' && <Body data={data} day={day} update={update} />}
    </div>
  )
}

function Habit({ data, day }: { data: AppData; day: string }) {
  const [shown, setShown] = useState(day)
  const m = monthStats(data, shown)
  const isNow = shown.slice(0, 7) === day.slice(0, 7)
  const phase = PHASES.findIndex((p) => day >= p.from && day <= p.to)
  const levelUps = data.sessions.flatMap((s) => s.changes.filter((c) => c.kind === 'up').map((c) => ({ ...c, day: s.day }))).reverse()
  const nextGoal = MILESTONES.find((x) => !x.done(data))
  return (
    <>
      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" aria-label="Previous month" className="h-12 w-12 rounded-xl bg-raised text-2xl font-bold disabled:opacity-30" disabled={m.ym <= data.startDay.slice(0, 7)} onClick={() => setShown(addDays(`${m.ym}-01`, -1))}>‹</button>
          <h2>{niceDay(shown, { month: 'long', year: 'numeric' })}</h2>
          <button type="button" aria-label="Next month" className="h-12 w-12 rounded-xl bg-raised text-2xl font-bold disabled:opacity-30" disabled={isNow} onClick={() => setShown(addDays(`${m.ym}-${daysInMonth(shown)}`, 1))}>›</button>
        </div>
        <div className="mb-2 flex items-baseline justify-between"><span><b className="num text-4xl font-extrabold">{m.done.size}</b> <span className="text-dim">of {m.planned} nights</span></span><b className="num text-xl">{Math.round(m.pct * 100)}%</b></div>
        <Bar value={m.pct} label="Nights this month" tone="bg-mint" thick />
        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="text-base text-dim">{d}</span>)}
          {Array.from({ length: m.offset }, (_, i) => <span key={`x${i}`} />)}
          {Array.from({ length: m.total }, (_, i) => {
            const k = `${m.ym}-${String(i + 1).padStart(2, '0')}`
            const on = m.done.has(k)
            return <span key={k} aria-label={on ? `${i + 1}, done` : `${i + 1}`} className={`num flex aspect-square items-center justify-center rounded-xl text-base ${on ? 'bg-mint font-extrabold text-ink' : k === day ? 'border-2 border-cream font-bold' : 'text-dim'}`}>{i + 1}</span>
          })}
        </div>
      </section>
      <section className="grid grid-cols-3 gap-3 text-center">
        {[[data.sessions.length, 'sessions'], [streak(data, day), 'in a row'], [bestStreak(data), 'best run']].map(([n, t]) => (
          <div key={t} className="rounded-3xl bg-panel py-4"><b className="num block text-3xl font-extrabold">{n}</b><span className="text-base text-dim">{t}</span></div>
        ))}
      </section>
      <section>
        <h2 className="mb-3">Road to December 2027</h2>
        <ol className="flex gap-1" aria-hidden="true">{PHASES.map((p, i) => <li key={p.name} className={`h-3 flex-1 rounded-full ${i < phase ? 'bg-mint' : i === phase ? 'bg-coral' : 'bg-raised'}`} />)}</ol>
        {phase >= 0 && <p className="mt-2"><b>{PHASES[phase].name}.</b> <span className="text-dim">{PHASES[phase].focus}, until {niceDay(PHASES[phase].to)}.</span></p>}
        <ul className="mt-3">
          {MILESTONES.map((x) => {
            const ok = x.done(data)
            return (
              <li key={x.name} className="flex min-h-[52px] items-center gap-4 border-b border-line py-2">
                <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-base font-extrabold ${ok ? 'bg-mint text-ink' : x === nextGoal ? 'border-[3px] border-coral' : 'border-2 border-line'}`}>{ok ? '✓' : ''}</span>
                <span className={`flex-1 ${ok ? 'text-dim' : 'font-bold'}`}>{x.name}<span className="sr-only">{ok ? ', done' : ''}</span></span><span className="text-base text-dim">{x.by}</span>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-base text-dim">Dates are guides. Your logged reps decide when you level up.</p>
      </section>
      {levelUps.length > 0 && (
        <section><h2 className="mb-2">Level-ups</h2>
          <ul>{levelUps.slice(0, 12).map((c, i) => <li key={i} className="flex justify-between gap-4 border-b border-line py-3"><span className="font-bold">{changeText(c).replace('New move unlocked: ', '')}</span><span className="whitespace-nowrap text-dim">{niceDay(c.day)}</span></li>)}</ul>
        </section>
      )}
      {data.sessions.length > 0 && (
        <section><h2 className="mb-2">Recent sessions</h2>
          <ul>{[...data.sessions].reverse().slice(0, 10).map((s) => <li key={s.startedAt} className="flex justify-between gap-4 border-b border-line py-3"><span><b>{NIGHTS[s.night].name}</b><span className="block text-base text-dim">{Math.max(1, Math.round(s.seconds / 60))} min{s.sets.length ? `, ${s.sets.length} ${s.sets.length === 1 ? 'set' : 'sets'}` : ''}</span></span><span className="text-dim">{niceDay(s.day)}</span></li>)}</ul>
        </section>
      )}
    </>
  )
}

function Moves({ data, onOpen }: { data: AppData; onOpen: (ex: string, step?: 0 | 1 | 2) => void }) {
  const s = data.settings
  const hidden: LadderId[] = [s.table ? 'rowFloor' : 'rowTable', s.backpack ? 'biceps' : 'bicepsPack']
  // Abs and arms first: they are the priority
  const order: LadderId[] = ['biceps', 'bicepsPack', 'frontCore', 'sideCore', 'legRaise', 'push', 'rowTable', 'rowFloor', 'shoulders', 'triceps', 'rearDelt', 'quads', 'hams', 'revNordic', 'thrust', 'calves']
  return (
    <section>
      <p className="mb-2 text-dim">Each block is a harder move. Filled blocks are the ones you have reached.</p>
      <ul>
        {order.filter((id) => !hidden.includes(id)).map((id) => {
          const l = LADDERS.find((x) => x.id === id)!
          const st = data.ladders[id], ex = currentEx(id, st, s), tier = Math.min(st.tier, maxTier(id, s))
          const [min, max] = rangeFor(id, ex)
          const top = maxTier(id, s)
          return (
            <li key={id} className="border-b border-line">
              <button type="button" className="w-full py-4 text-left" onClick={() => onOpen(ex, st.tempoStep)}>
                <span className="flex items-baseline justify-between gap-3"><span className="text-lg font-bold">{l.name}</span><span className="num whitespace-nowrap text-base text-dim">Target {st.target}{EX[ex].mode === 'hold' ? 's' : ''}, next at {max}{EX[ex].mode === 'hold' ? 's' : ''}</span></span>
                <span className="my-2 flex gap-1" role="img" aria-label={`Tier ${tier + 1} of ${top + 1}`}>
                  {l.tiers.slice(0, top + 1).map((t, i) => (
                    <span key={t} className="h-4 flex-1 overflow-hidden rounded-md bg-raised">
                      <span className={`block h-full ${i < tier ? 'bg-mint' : 'bg-coral'}`} style={{ width: i < tier ? '100%' : i === tier ? `${Math.max(12, ((st.target - min) / (max - min)) * 100)}%` : 0 }} />
                    </span>
                  ))}
                </span>
                <span className="block text-base"><b>{EX[ex].name}</b>{tier < top && <span className="text-dim">, then {EX[l.tiers[tier + 1]].name.toLowerCase()}</span>}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const signed = (n: number) => `${n > 0.049 ? '+' : n < -0.049 ? '−' : ''}${Math.abs(n).toFixed(1)}`

function Body({ data, day, update }: { data: AppData; day: string; update: Update }) {
  const [adding, setAdding] = useState(false)
  const [edit, setEdit] = useState<Measurement | null>(null)
  const s = data.settings
  const conv = (kind: MetricKind, p: Point[]) => p.map((q) => ({ ...q, value: toUnit(kind, q.value, s) }))
  const weight = series(data, 'weight'), R = series(data, 'bicepR'), L = series(data, 'bicepL'), waist = series(data, 'waist')
  const wAvg = weeklyAverage(weight), wChange = totalChange(weight, true)
  const recent = wAvg.filter((p) => p.day >= addDays(day, -42))
  const falling = recent.length >= 6 && recent[recent.length - 1].value - recent[0].value < -0.7
  const stat = (name: string, kind: MetricKind, pts: Point[], avg: boolean) => {
    const ch = totalChange(pts, avg), cur = avg ? weeklyAverage(pts) : pts
    return (
      <div className="flex-1"><p className="text-base text-dim">{name}</p>
        <p className="num text-3xl font-extrabold">{toUnit(kind, cur[cur.length - 1].value, s).toFixed(1)} <span className="text-lg font-bold text-dim">{unitOf(kind, s)}</span></p>
        <p className="num font-bold">{ch === null ? <span className="font-normal text-dim">First reading</span> : <>{signed(toUnit(kind, ch, s))} {unitOf(kind, s)} <span className="font-normal text-dim">since start</span></>}</p></div>
    )
  }
  return (
    <>
      <button type="button" className="btn-go" onClick={() => setAdding(true)}>Add a measurement</button>
      {!data.measurements.length && <p className="text-dim">Add your weight and biceps now, so you can see the change since day one.</p>}
      {R.length + L.length > 0 && (
        <section className="card"><h2 className="mb-3">Biceps</h2>
          <div className="mb-4 flex gap-4">{R.length > 0 && stat('Right', 'bicepR', R, false)}{L.length > 0 && stat('Left', 'bicepL', L, false)}</div>
          <LineChart unit={s.lengthUnit} label="Biceps size over time" lines={[...(R.length ? [{ name: 'Right', color: '#e0764f', points: conv('bicepR', R) }] : []), ...(L.length ? [{ name: 'Left', color: '#8b8fe0', points: conv('bicepL', L) }] : [])]} />
        </section>
      )}
      {weight.length > 0 && (
        <section className="card"><h2 className="mb-3">Body weight</h2>
          <div className="mb-4">{stat('7-day average', 'weight', weight, true)}</div>
          <LineChart unit={s.weightUnit} label="Body weight, 7-day average" lines={[{ name: '7-day average', color: '#e0764f', points: conv('weight', wAvg), dots: conv('weight', weight) }]} />
          {wChange !== null && <p className="mt-2 text-base text-dim">The line is the 7-day average. Dots are single weigh-ins.</p>}
          {falling && <p className="mt-3 rounded-2xl bg-raised p-4"><b className="text-butter">Your weight is drifting down.</b> Muscle is hard to build while losing weight, even with good training.</p>}
        </section>
      )}
      {waist.length > 0 && (
        <section className="card"><h2 className="mb-3">Waist</h2><div className="mb-4">{stat('Latest', 'waist', waist, false)}</div>
          <LineChart unit={s.lengthUnit} label="Waist over time" lines={[{ name: 'Waist', color: '#e0764f', points: conv('waist', waist) }]} /></section>
      )}
      {data.measurements.length > 0 && (
        <section><h2 className="mb-1">All entries</h2><p className="text-base text-dim">Tap one to change or delete it.</p>
          <ul>{[...data.measurements].reverse().slice(0, 60).map((m) => (
            <li key={m.id}><button type="button" className="flex min-h-[56px] w-full items-center justify-between gap-3 border-b border-line py-2 text-left" onClick={() => setEdit(m)}>
              <span><b>{METRIC_NAME[m.kind]}</b><span className="block text-base text-dim">{niceDay(m.day)}{m.pumped ? ', pumped, off the trend' : ''}</span></span>
              <span className="num text-lg font-bold">{toUnit(m.kind, m.value, s).toFixed(1)} {unitOf(m.kind, s)}</span></button></li>
          ))}</ul>
        </section>
      )}
      {adding && <AddSheet data={data} day={day} update={update} onClose={() => setAdding(false)} />}
      {edit && <EditSheet data={data} m={edit} update={update} onClose={() => setEdit(null)} />}
    </>
  )
}

function AddSheet({ data, day, update, onClose }: { data: AppData; day: string; update: Update; onClose: () => void }) {
  const m = useMeasures(data, ['weight', 'bicepR', 'bicepL', 'waist'])
  return (
    <Sheet title="Add a measurement" onClose={onClose}>
      <div className="space-y-4">{m.fields}<ArmGuide data={data} />
        <button type="button" className="btn-go" disabled={!m.any} onClick={() => { const v = m.read(); if (v) { update((d) => v.reduce((x, q) => addMeasurement(x, { ...q, at: Date.now(), day }), d)); onClose() } }}>Save</button></div>
    </Sheet>
  )
}
function EditSheet({ data, m, update, onClose }: { data: AppData; m: Measurement; update: Update; onClose: () => void }) {
  const [text, setText] = useState(toUnit(m.kind, m.value, data.settings).toFixed(1))
  const [err, setErr] = useState('')
  const save = () => {
    const v = parseMeasure(text, m.kind, data.settings)
    if (typeof v === 'string') return setErr(v)
    update((d) => ({ ...d, measurements: d.measurements.map((x) => (x.id === m.id ? { ...x, value: v } : x)) })); onClose()
  }
  return (
    <Sheet title={`${METRIC_NAME[m.kind]}, ${niceDay(m.day)}`} onClose={onClose}>
      <div className="space-y-3">
        <input aria-label={`${METRIC_NAME[m.kind]} in ${unitOf(m.kind, data.settings)}`} className="field num text-2xl font-bold" inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); setErr('') }} />
        {err && <p role="alert" className="font-bold text-butter">{err}</p>}
        {isArm(m.kind) && m.pumped && <p className="text-base text-dim">Taken soon after training, so it is off the trend.</p>}
        <button type="button" className="btn-go" onClick={save}>Save</button>
        <button type="button" className="btn-line" onClick={() => { update((d) => ({ ...d, measurements: d.measurements.filter((x) => x.id !== m.id) })); onClose() }}>Delete entry</button>
      </div>
    </Sheet>
  )
}
