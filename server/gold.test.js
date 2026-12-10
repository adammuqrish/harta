import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchGoldPrice, pricePerGram } from './gold.js'

function respond(body, ok = true) {
  return { ok, json: async () => body }
}

describe('gold price', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('converts usd per ounce to RM per gram', () => {
    expect(pricePerGram(3915, 4.078759)).toBeCloseTo(513.4, 1)
  })

  it('returns the price and a fetch time when both sources answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => (url.includes('gold-api') ? respond({ price: 3915 }) : respond({ rates: { MYR: 4.078759 } }))),
    )
    const { goldPerGram, fetchedAt } = await fetchGoldPrice()
    expect(goldPerGram).toBeCloseTo(513.4, 1)
    expect(new Date(fetchedAt).toString()).not.toBe('Invalid Date')
  })

  it('throws when one source is down, so the stored price is kept', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => (url.includes('gold-api') ? respond({}, false) : respond({ rates: { MYR: 4 } }))),
    )
    await expect(fetchGoldPrice()).rejects.toThrow('Harga emas tak dapat diambil')
  })

  it('throws when the answer has no number', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respond({ rates: {} })))
    await expect(fetchGoldPrice()).rejects.toThrow('Harga emas tak dapat diambil')
  })
})
