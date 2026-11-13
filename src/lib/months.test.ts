import { describe, expect, it } from 'vitest'
import { dateOf, formatMonth, lastNMonths, monthOf, prevMonth } from './months'
describe('months', () => {
  it('monthOf pads single digit month', () => {
    expect(monthOf(new Date(2026, 0, 15))).toBe('2026-01')
  })

  it('prevMonth rolls back across a year', () => {
    expect(prevMonth('2026-01')).toBe('2025-12')
    expect(prevMonth('2026-11')).toBe('2026-10')
  })

  it('lastNMonths returns ascending months ending at end', () => {
    expect(lastNMonths('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02'])
  })

  it('formatMonth uses Malay month names', () => {
    expect(formatMonth('2026-11')).toBe('November 2026')
    expect(formatMonth('2026-08')).toBe('Ogos 2026')
  })

  it('dateOf pads a full local date', () => {
    expect(dateOf(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
