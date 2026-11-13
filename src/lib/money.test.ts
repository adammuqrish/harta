import { describe, expect, it } from 'vitest'
import { formatRM } from './money'

describe('formatRM', () => {
  it('formats whole ringgit with thousands separator', () => {
    expect(formatRM(152400)).toBe('RM 152,400')
  })

  it('puts the minus before RM', () => {
    expect(formatRM(-40000)).toBe('\u2212RM 40,000')
  })

  it('drops sen', () => {
    expect(formatRM(1234.56)).toBe('RM 1,235')
  })

  it('formats zero without a sign', () => {
    expect(formatRM(0)).toBe('RM 0')
  })
})
