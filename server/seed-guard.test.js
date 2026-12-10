import { describe, expect, it } from 'vitest'
import { seedBlocked } from './seed-guard.js'

describe('seedBlocked', () => {
  it('allows a seed into an empty database', () => {
    expect(seedBlocked({ accounts: 0, transactions: 0 }, [])).toBe(false)
  })

  it('blocks a seed when accounts already exist', () => {
    expect(seedBlocked({ accounts: 3, transactions: 0 }, [])).toBe(true)
  })

  it('blocks a seed when only transactions exist', () => {
    expect(seedBlocked({ accounts: 0, transactions: 5 }, [])).toBe(true)
  })

  it('lets --force through when data exists', () => {
    expect(seedBlocked({ accounts: 3, transactions: 5 }, ['--force'])).toBe(false)
  })
})
