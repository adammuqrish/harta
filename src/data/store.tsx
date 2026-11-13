import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
import { EMPTY_DATA } from './types'
import type { HartaData } from './types'
import { reduceHarta, type Action } from './reducer'

const KEY = 'harta'

function looksLikeData(value: unknown): value is HartaData {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    v.version === 1 &&
    Array.isArray(v.accounts) &&
    Array.isArray(v.balances) &&
    Array.isArray(v.goals) &&
    typeof v.settings === 'object' &&
    v.settings !== null
  )
}

export function loadData(): HartaData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY_DATA
    const parsed: unknown = JSON.parse(raw)
    return looksLikeData(parsed) ? parsed : EMPTY_DATA
  } catch {
    return EMPTY_DATA
  }
}

export function saveData(data: HartaData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

interface HartaContext {
  data: HartaData
  dispatch: (action: Action) => void
}

const Ctx = createContext<HartaContext | null>(null)

export function HartaProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reduceHarta, null, loadData)

  useEffect(() => {
    saveData(data)
  }, [data])

  return <Ctx.Provider value={{ data, dispatch }}>{children}</Ctx.Provider>
}

export function useHarta(): HartaContext {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useHarta mesti digunakan dalam HartaProvider')
  return ctx
}
