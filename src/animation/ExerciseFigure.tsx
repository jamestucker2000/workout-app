import { useEffect, useMemo, useRef } from 'react'
import { EX } from '../data/exercises'
import { tempoFor } from '../engine/progression'
import { prefersStill } from '../hooks/device'
import { CLIPS } from './clips'
import { drawScene, fit } from './draw'
import { beatAt, halfRep, loopSeconds } from './timing'

interface Props {
  id: string
  tempoStep?: 0 | 1 | 2
  className?: string
  /** a single frame, for lists */
  still?: boolean
  /** big "Down 3" readout */
  readout?: boolean
  paused?: boolean
}
const DEFAULT_PHASES = ['Down', 'Pause', 'Up'] as const
const bare = (s: string) => s.replace(/ \d+s$/, '')

/** Plays any exercise in a loop at its real tempo. */
export function ExerciseFigure({ id, tempoStep = 0, className = '', still, readout, paused }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const ex = EX[id]
  const tempo = useMemo(() => tempoFor(id, tempoStep), [id, tempoStep])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const clip = CLIPS[id]
    const active = new Set(ex.muscles)
    let w = 0, h = 0, frame = fit(clip, 300, 200), raf = 0, last = -1
    const draw = (p: number, t: number) => { ctx.clearRect(0, 0, w, h); drawScene(ctx, clip, p, t, frame, active) }
    const resize = () => {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      const dpr = Math.min(window.devicePixelRatio || 1, still ? 2 : 2.5)
      w = r.width; h = r.height
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      frame = fit(clip, w, h, still ? 4 : 14)
      last = -1
      if (still || paused) draw(still ? 0.75 : 0, 0.1)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el); resize()
    if (still || paused) return () => ro.disconnect()

    const calm = prefersStill()
    const loop = loopSeconds(tempo)
    const start = performance.now()
    const phases = ex.phases ?? DEFAULT_PHASES
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const time = (now - start) / 1000
      // 40 frames a second is smooth here and saves battery
      if (now - last < 24) return
      last = now
      const b = beatAt(tempo, time)
      const p = id === 'one-half-split-squat' ? halfRep(b) : b.p
      // With reduced motion on, show only the start and end positions
      draw(calm ? (b.phase === 1 || b.phase === 2 ? 1 : 0) : p, (time % (loop * 2)) / (loop * 2))
      if (label.current && count.current && bar.current) {
        const hold = ex.mode === 'hold'
        label.current.textContent = hold ? 'Hold' : b.phase === 3 ? 'Reset' : bare(phases[b.phase])
        count.current.textContent = hold || b.phase === 3 ? '' : String(Math.ceil(b.left - 0.001) || 1)
        bar.current.style.transform = `scaleX(${hold ? 1 : b.phase === 0 ? b.through : b.phase === 1 ? 1 : b.phase === 2 ? 1 - b.through : 0})`
      }
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [id, ex, tempo, still, paused])

  if (!readout) return <canvas ref={canvas} role="img" aria-label={`${ex.name} demonstration`} className={`block w-full ${className}`} />
  return (
    <div className="relative">
      <canvas ref={canvas} role="img" aria-label={`${ex.name} demonstration`} className={`block w-full ${className}`} />
      <div className="flex items-center gap-3 px-1 pt-1" aria-hidden="true">
        <div className="flex w-36 items-baseline gap-2 text-xl font-bold"><span ref={label} /><span ref={count} className="num text-coral" /></div>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised"><div ref={bar} className="h-full origin-left rounded-full bg-coral" /></div>
      </div>
    </div>
  )
}

/** "3s down · 1s pause · 1s up" */
export function tempoText(id: string, step: 0 | 1 | 2 = 0): string {
  const e = EX[id]
  if (e.mode === 'hold') return 'Steady hold'
  if (e.mode === 'timed') return 'Slow and easy'
  const t = tempoFor(id, step)
  const names = e.phases ?? DEFAULT_PHASES
  return names.map((n, i) => (t[i] ? `${bare(n)} ${t[i]}s` : '')).filter(Boolean).join(' · ')
}
