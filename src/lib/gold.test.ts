import { describe, expect, it } from 'vitest'
import { isStale, pricePerGram } from './gold'

describe('gold', () => {
  it('converts usd per ounce to RM per gram', () => {
    expect(pricePerGram(3915, 4.078759)).toBeCloseTo(513.4, 1)
  })

  it('isStale is true when never fetched', () => {
    expect(isStale(null, new Date(2026, 10, 13))).toBe(true)
  })

  it('isStale is false within 12 hours', () => {
    expect(isStale('2026-11-13T00:00:00.000Z', new Date('2026-11-13T06:00:00Z'))).toBe(false)
  })

  it('isStale is true after 12 hours', () => {
    expect(isStale('2026-11-12T00:00:00.000Z', new Date('2026-11-13T03:00:00Z'))).toBe(true)
  })
})
