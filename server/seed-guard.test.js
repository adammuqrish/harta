import { describe, expect, it } from 'vitest'
import { seedBlocked } from './seed-guard.js'

describe('seedBlocked', () => {
  it('allows a seed into an empty database', () => {
    expect(seedBlocked(0, [])).toBe(false)
  })

  it('blocks a seed when accounts already exist', () => {
    expect(seedBlocked(3, [])).toBe(true)
  })

  it('lets --force through when accounts already exist', () => {
    expect(seedBlocked(3, ['--force'])).toBe(false)
  })
})
