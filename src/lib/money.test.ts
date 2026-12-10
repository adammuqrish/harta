import { describe, expect, it } from 'vitest'
import { formatRM } from './money'

describe('formatRM', () => {
  it('formats whole ringgit with thousands separator and sen', () => {
    expect(formatRM(152400)).toBe('RM 152,400.00')
  })

  it('keeps the sen', () => {
    expect(formatRM(1000.50)).toBe('RM 1,000.50')
  })

  it('puts the minus before RM', () => {
    expect(formatRM(-40000)).toBe('\u2212RM 40,000.00')
  })

  it('formats zero without a sign', () => {
    expect(formatRM(0)).toBe('RM 0.00')
  })
})
