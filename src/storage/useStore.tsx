import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { trainingDay } from '../engine/dates'
import type { AppData } from '../engine/types'
import { load, save } from './store'

interface Store { data: AppData; update: (f: (d: AppData) => AppData) => void; saveFailed: boolean; recovered: boolean }
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [first] = useState(() => load(trainingDay(new Date())))
  const ref = useRef(first.data)
  const [data, setData] = useState(first.data)
  const [saveFailed, setFailed] = useState(false)
  // Saved on every change, so closing the app never loses a set
  const update = useCallback((f: (d: AppData) => AppData) => {
    ref.current = f(ref.current)
    setFailed(!save(ref.current))
    setData(ref.current)
  }, [])
  return <Ctx.Provider value={{ data, update, saveFailed, recovered: first.recovered }}>{children}</Ctx.Provider>
}
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('Store missing')
  return s
}
