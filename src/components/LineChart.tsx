import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Point } from '../engine/body'
import { daysBetween } from '../engine/dates'
import { niceDay } from './ui'

export interface Line { name: string; color: string; points: Point[]; /** faint raw readings behind the line */ dots?: Point[] }

/** Touch and drag to read any day. */
export function LineChart({ lines, unit, label }: { lines: Line[]; unit: string; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(320)
  const [at, setAt] = useState<number | null>(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const all = lines.flatMap((l) => [...l.points, ...(l.dots ?? [])])
  if (!all.length) return null
  const days = [...new Set(lines.flatMap((l) => l.points.map((p) => p.day)))].sort()
  const first = days[0], span = Math.max(1, daysBetween(first, days[days.length - 1]))
  const H = 190, L = 40, R = 14, T = 12, B = 28
  let lo = Math.min(...all.map((p) => p.value)), hi = Math.max(...all.map((p) => p.value))
  // Never zoom in so far that normal daily wobble looks dramatic
  const pad = Math.max(0, 2 - (hi - lo)) / 2 + (hi - lo) * 0.12
  lo -= pad; hi += pad
  const x = (d: string) => (days.length === 1 ? (L + w - R) / 2 : L + (daysBetween(first, d) / span) * (w - L - R))
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B)
  const raw = (hi - lo) / 3, step = [0.5, 1, 2, 5, 10, 20].find((s) => s >= raw) ?? 50
  const ticks: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v)
  const move = (e: PointerEvent) => {
    const px = e.clientX - box.current!.getBoundingClientRect().left
    setAt(days.reduce((b, d, i) => (Math.abs(x(d) - px) < Math.abs(x(days[b]) - px) ? i : b), 0))
  }
  const day = at === null ? null : days[Math.min(at, days.length - 1)]
  const fmt = (n: number) => n.toFixed(1)
  return (
    <div>
      {lines.length > 1 && <div className="mb-1 flex gap-5">{lines.map((l) => <span key={l.name} className="flex items-center gap-2 text-base"><span className="h-3 w-3 rounded-full" style={{ background: l.color }} />{l.name}</span>)}</div>}
      <div className="min-h-[26px] text-base" aria-live="polite">
        {day ? <span><b>{niceDay(day)}</b>{lines.map((l) => { const p = l.points.find((q) => q.day === day); return p ? <span key={l.name} className="num"> · {lines.length > 1 ? `${l.name} ` : ''}{fmt(p.value)} {unit}</span> : null })}</span>
          : <span className="text-dim">Touch the chart to read a day</span>}
      </div>
      <div ref={box} style={{ touchAction: 'pan-y' }} onPointerDown={move} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && move(e)} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H} role="img" aria-label={label} className="block">
          {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke="#343d4c" strokeWidth="1" /><text x={L - 8} y={y(t) + 5} textAnchor="end" fill="#a9afbb" fontSize="14">{step < 1 ? t.toFixed(1) : t}</text></g>)}
          <text x={days.length === 1 ? x(first) : L} y={H - 6} textAnchor={days.length === 1 ? 'middle' : 'start'} fill="#a9afbb" fontSize="14">{niceDay(first)}</text>
          {days.length > 1 && <text x={w - R} y={H - 6} textAnchor="end" fill="#a9afbb" fontSize="14">{niceDay(days[days.length - 1])}</text>}
          {day && <line x1={x(day)} x2={x(day)} y1={T} y2={H - B} stroke="#a9afbb" strokeWidth="1" />}
          {lines.map((l) => (
            <g key={l.name}>
              {l.dots?.map((p) => <circle key={p.day} cx={x(p.day)} cy={y(p.value)} r="2.5" fill="#a9afbb" opacity="0.45" />)}
              <polyline points={l.points.map((p) => `${x(p.day)},${y(p.value)}`).join(' ')} fill="none" stroke={l.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              {l.points.filter((p, i) => i === l.points.length - 1 || p.day === day || l.points.length <= 12 && !l.dots).map((p) => <circle key={p.day} cx={x(p.day)} cy={y(p.value)} r="5" fill={l.color} stroke="#1b2029" strokeWidth="2" />)}
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
