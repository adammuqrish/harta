import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import type { HartaData } from './types'
import { reduceHarta, type Action } from './reducer'
import { parseStored } from './parseStored'
import { startingData } from './seed'

const KEY = 'harta'

export function readRaw(): string | null {
  return localStorage.getItem(KEY)
}

export function saveData(data: HartaData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // storage full or private mode: keep the app alive so an export can still rescue the data
  }
}

interface HartaContext {
  data: HartaData
  dispatch: (action: Action) => void
  dataUnreadable: boolean
  markRecovered: () => void
}

const Ctx = createContext<HartaContext | null>(null)

export function HartaProvider({ children }: { children: ReactNode }) {
  const initial = useRef<{ data: HartaData; failed: boolean } | null>(null)
  if (initial.current === null) {
    const stored = parseStored(readRaw())
    initial.current = { data: startingData(stored), failed: stored.failed }
  }

  const [data, dispatch] = useReducer(reduceHarta, initial.current.data)
  const [dataUnreadable, setDataUnreadable] = useState(initial.current.failed)

  // never write on mount when reading failed: that write would destroy the only copy
  const skipNextSave = useRef(initial.current.failed)

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false
      return
    }
    saveData(data)
  }, [data])

  return (
    <Ctx.Provider value={{ data, dispatch, dataUnreadable, markRecovered: () => setDataUnreadable(false) }}>
      {children}
    </Ctx.Provider>
  )
}

export function useHarta(): HartaContext {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useHarta mesti digunakan dalam HartaProvider')
  return ctx
}
