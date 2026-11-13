import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { HartaData } from './types'
import { EMPTY_DATA } from './types'
import { reduceHarta, type Action } from './reducer'

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const API = API_BASE

type Status = 'loading' | 'ready' | 'error'

interface HartaContext {
  data: HartaData
  status: Status
  saveError: boolean
  dispatch: (action: Action) => void
  reload: () => void
}

const Ctx = createContext<HartaContext | null>(null)

export function HartaProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reduceHarta, EMPTY_DATA)
  const [status, setStatus] = useState<Status>('loading')
  const [saveError, setSaveError] = useState(false)
  const skipNextSave = useRef(true)

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const response = await fetch(`${API}/api/data`)
      if (!response.ok) throw new Error('read failed')
      const payload = (await response.json()) as HartaData
      skipNextSave.current = true
      dispatch({ type: 'replaceAll', data: payload })
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (status !== 'ready') return
    if (skipNextSave.current) {
      skipNextSave.current = false
      return
    }
    const timer = setTimeout(() => {
      fetch(`${API}/api/data`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      })
        .then((response) => setSaveError(!response.ok))
        .catch(() => setSaveError(true))
    }, 300)
    return () => clearTimeout(timer)
  }, [data, status])

  return (
    <Ctx.Provider value={{ data, status, saveError, dispatch, reload: load }}>
      {children}
    </Ctx.Provider>
  )
}

export function useHarta(): HartaContext {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useHarta mesti digunakan dalam HartaProvider')
  return ctx
}
