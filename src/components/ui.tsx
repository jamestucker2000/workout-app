import { useEffect, useRef, type ReactNode } from 'react'

export function Bar({ value, label, tone = 'bg-coral', thick }: { value: number; label: string; tone?: string; thick?: boolean }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
      className={`overflow-hidden rounded-full bg-raised ${thick ? 'h-5' : 'h-3'}`}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Stepper({ value, onChange, min = 0, max = 999, unit, by = 1, big }: {
  value: number; onChange: (n: number) => void; min?: number; max?: number; unit: string; by?: number; big?: boolean
}) {
  const set = (n: number) => onChange(Math.max(min, Math.min(max, n)))
  const b = 'flex h-16 w-16 flex-none items-center justify-center rounded-2xl bg-raised text-4xl font-bold active:scale-95 disabled:opacity-40'
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" className={b} aria-label={`Fewer ${unit}`} disabled={value <= min} onClick={() => set(value - by)}>−</button>
      <div className="text-center" aria-live="polite">
        <span className={`num font-extrabold leading-none ${big ? 'text-6xl' : 'text-4xl'}`}>{value}</span>
        <span className="mt-1 block text-base text-dim">{unit}</span>
      </div>
      <button type="button" className={b} aria-label={`More ${unit}`} disabled={value >= max} onClick={() => set(value + by)}>+</button>
    </div>
  )
}

export function Choice<T extends string>({ options, value, onChange, label }: {
  options: { id: T; label: string }[]; value: T | undefined; onChange: (v: T) => void; label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={`min-h-[52px] flex-1 rounded-2xl px-2 text-base font-bold leading-tight ${value === o.id ? 'bg-cream text-ink' : 'bg-raised text-cream'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, title, note }: { on: boolean; onChange: (b: boolean) => void; title: string; note?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-[60px] w-full items-center gap-4 py-2 text-left">
      <span className="flex-1"><span className="block font-bold">{title}</span>{note && <span className="block text-base text-dim">{note}</span>}</span>
      <span className={`flex h-9 w-16 flex-none items-center rounded-full p-1 transition-colors ${on ? 'justify-end bg-mint' : 'justify-start bg-raised'}`}>
        <span className={`h-7 w-7 rounded-full ${on ? 'bg-ink' : 'bg-dim'}`} />
      </span>
    </button>
  )
}

/** Slides up from the bottom, within thumb reach. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('keydown', esc); before?.focus?.() }
    // eslint-disable-next-line
  }, [])
  return (
    <div className="pane z-50 flex flex-col justify-end bg-black/70" onClick={onClose}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[88%] overflow-y-auto rounded-t-[32px] bg-panel px-5 pt-6 outline-none" style={{ paddingBottom: 'calc(20px + var(--bottom))' }}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} className="-mr-1 -mt-1 min-h-[48px] rounded-xl px-3 font-bold text-dim">Close</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const clock = (s: number) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }
export const niceDay = (key: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, o)
}
