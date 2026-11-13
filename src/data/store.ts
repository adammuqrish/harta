import { create } from 'zustand'
import { EMPTY_DATA } from './types'
import type { HartaData } from './types'
import { reduceHarta, type Action } from './reducer'

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

type Status = 'loading' | 'ready' | 'error'

interface HartaStore {
  data: HartaData
  status: Status
  saveError: boolean
  lastSavedAt: number | null
  dispatch: (action: Action) => void
  reload: () => Promise<void>
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

async function pushData(keepalive = false) {
  try {
    const response = await fetch(`${API_BASE}/api/data`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(useHarta.getState().data),
      keepalive,
    })
    useHarta.setState({ saveError: !response.ok })
    if (response.ok) useHarta.setState({ lastSavedAt: Date.now() })
  } catch {
    useHarta.setState({ saveError: true })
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
  lastSavedAt: null,

  dispatch: (action) => {
    set((state) => ({ data: reduceHarta(state.data, action) }))
    scheduleSave()
  },

  reload: async () => {
    set({ status: 'loading' })
    try {
      const response = await fetch(`${API_BASE}/api/data`)
      if (!response.ok) throw new Error('read failed')
      set({ data: (await response.json()) as HartaData, status: 'ready' })
    } catch {
      set({ status: 'error' })
    }
  },
}))
