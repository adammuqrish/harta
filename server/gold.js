const GOLD_URL = 'https://api.gold-api.com/price/XAU'
const FX_URL = 'https://open.er-api.com/v6/latest/USD'
const GRAMS_PER_OUNCE = 31.1035
export const GOLD_FAILED = 'Harga emas tak dapat diambil. Cuba lagi nanti.'

export function pricePerGram(usdPerOunce, myrPerUsd) {
  return (usdPerOunce * myrPerUsd) / GRAMS_PER_OUNCE
}

// Throws on any failure, so the caller keeps the last good price.
export async function fetchGoldPrice() {
  let gold
  let fx
  try {
    const [goldRes, fxRes] = await Promise.all([
      fetch(GOLD_URL, { signal: AbortSignal.timeout(10_000) }),
      fetch(FX_URL, { signal: AbortSignal.timeout(10_000) }),
    ])
    if (!goldRes.ok || !fxRes.ok) throw new Error(GOLD_FAILED)
    gold = await goldRes.json()
    fx = await fxRes.json()
  } catch {
    throw new Error(GOLD_FAILED)
  }
  const usdPerOunce = gold?.price
  const myrPerUsd = fx?.rates?.MYR
  if (typeof usdPerOunce !== 'number' || typeof myrPerUsd !== 'number') throw new Error(GOLD_FAILED)
  return { goldPerGram: pricePerGram(usdPerOunce, myrPerUsd), fetchedAt: new Date().toISOString() }
}
