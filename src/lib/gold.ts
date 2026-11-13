export const GRAMS_PER_OUNCE = 31.1035

const GOLD_URL = 'https://api.gold-api.com/price/XAU'
const FX_URL = 'https://open.er-api.com/v6/latest/USD'
const FAILED = 'Harga emas tak dapat diambil. Cuba lagi nanti.'

export function pricePerGram(usdPerOunce: number, myrPerUsd: number): number {
  return (usdPerOunce * myrPerUsd) / GRAMS_PER_OUNCE
}

export function isStale(fetchedAt: string | null, now: Date): boolean {
  if (fetchedAt === null) return true
  const hours = (now.getTime() - new Date(fetchedAt).getTime()) / 3_600_000
  return hours > 12
}

export async function fetchGold(): Promise<{ goldPerGram: number; fetchedAt: string }> {
  let usdPerOunce: unknown
  let myrPerUsd: unknown
  try {
    const [goldRes, fxRes] = await Promise.all([fetch(GOLD_URL), fetch(FX_URL)])
    if (!goldRes.ok || !fxRes.ok) throw new Error(FAILED)
    const gold = (await goldRes.json()) as { price?: unknown }
    const fx = (await fxRes.json()) as { rates?: { MYR?: unknown } }
    usdPerOunce = gold.price
    myrPerUsd = fx.rates?.MYR
  } catch {
    throw new Error(FAILED)
  }
  if (typeof usdPerOunce !== 'number' || typeof myrPerUsd !== 'number') throw new Error(FAILED)
  return {
    goldPerGram: pricePerGram(usdPerOunce, myrPerUsd),
    fetchedAt: new Date().toISOString(),
  }
}
