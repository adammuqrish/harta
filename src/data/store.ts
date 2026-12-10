import { create } from 'zustand'
import { EMPTY_DATA } from './types'
import type { HartaData } from './types'
import { reduceHarta, type Action } from './reducer'
import { reconcileBillTransactions } from '../lib/bills'

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

type Status = 'loading' | 'ready' | 'error'

interface HartaStore {
  data: HartaData
  status: Status
  saveError: boolean
  conflict: boolean
  pending: boolean
  dispatch: (action: Action) => void
  reload: () => Promise<void>
}

// the server's save counter, kept outside React state so bumping it never triggers a save
let rev = 0
let saveTimer: ReturnType<typeof setTimeout> | null = null
let inFlight = 0

async function pushData(keepalive = false) {
  const data = useHarta.getState().data
  inFlight++
  try {
    const response = await fetch(`${API_BASE}/api/data`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, settings: { ...data.settings, rev } }),
      keepalive,
    })
    if (response.status === 409) {
      useHarta.setState({ conflict: true })
      return
    }
    if (!response.ok) {
      useHarta.setState({ saveError: true })
      return
    }
    const body = (await response.json()) as { rev?: number }
    if (typeof body.rev === 'number') rev = body.rev
    useHarta.setState({ saveError: false, conflict: false })
  } catch {
    useHarta.setState({ saveError: true })
  } finally {
    inFlight--
    if (inFlight === 0 && saveTimer === null) useHarta.setState({ pending: false })
  }
}

function scheduleSave() {
  if (saveTimer !== null) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    void pushData()
  }, 300)
}

// a tab closed inside the 300 ms window would otherwise lose the last edit
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (saveTimer === null) return
    clearTimeout(saveTimer)
    saveTimer = null
    void pushData(true)
  })
}

export const useHarta = create<HartaStore>((set) => ({
  data: EMPTY_DATA,
  status: 'loading',
  saveError: false,
  conflict: false,
  pending: false,

  dispatch: (action) => {
    set((state) => ({ data: reduceHarta(state.data, action), pending: true }))
    scheduleSave()
  },

  reload: async () => {
    set({ status: 'loading', conflict: false, saveError: false })
    try {
      const response = await fetch(`${API_BASE}/api/data`)
      if (!response.ok) throw new Error('read failed')
      const payload = (await response.json()) as HartaData & { settings?: { rev?: number } }
      rev = payload.settings?.rev ?? 0
      set({ data: reconcileBillTransactions(payload), status: 'ready' })
    } catch {
      set({ status: 'error' })
    }
  },
}))
