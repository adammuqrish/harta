import { describe, expect, it } from 'vitest'
import { PRODUCTS } from './products'

describe('product catalogue', () => {
  it('does not invent a minimum for RIA ASNB', () => {
    const ria = PRODUCTS.find((p) => p.id === 'ria-asnb')
    expect(ria?.min).toBeNull()
    expect(ria?.kind).toBe('unit-trust')
    expect(ria?.risk).toBe('sederhana')
  })

  it('lists StashAway without a linked account', () => {
    const stashaway = PRODUCTS.find((p) => p.id === 'stashaway')
    expect(stashaway?.accountId).toBeUndefined()
    expect(stashaway?.fundCode).toBeUndefined()
  })
})
