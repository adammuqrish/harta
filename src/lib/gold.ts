import { API_BASE } from '../data/store'

const FAILED = 'Harga emas tak dapat diambil. Cuba lagi nanti.'

export function isStale(fetchedAt: string | null, now: Date): boolean {
  if (fetchedAt === null) return true
  const hours = (now.getTime() - new Date(fetchedAt).getTime()) / 3_600_000
  return hours > 12
}

// the server fetches the price and stores it; this only asks it to fetch now
export async function requestGoldRefresh(): Promise<{ goldPerGram: number; fetchedAt: string }> {
  try {
    const response = await fetch(`${API_BASE}/api/gold/refresh`, { method: 'POST' })
    if (!response.ok) throw new Error(FAILED)
    return (await response.json()) as { goldPerGram: number; fetchedAt: string }
  } catch {
    throw new Error(FAILED)
  }
}
