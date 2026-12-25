import { useEffect, useState } from 'react'

/** The current time, refreshed `ms` apart and straight away when you return to the app. */
export function useNow(ms: number, on = true): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [ms, on])
  return now
}
