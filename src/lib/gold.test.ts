import { describe, expect, it } from 'vitest'
import { isStale } from './gold'

describe('gold', () => {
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
