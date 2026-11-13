import { describe, expect, it } from 'vitest'
import type { Income } from '../data/types'
import { incomeInMonth, savingsRate } from './budget'

const incomes: Income[] = [
  { id: 'i1', date: '2026-11-01', source: 'Gaji', amount: 3500 },
  { id: 'i2', date: '2026-11-15', source: 'Dividen ASB', amount: 39.48 },
  { id: 'i3', date: '2026-10-01', source: 'Gaji', amount: 3500 },
]

describe('income', () => {
  it('adds only the months asked for', () => {
    expect(incomeInMonth(incomes, '2026-11')).toBe(3539.48)
  })

  it('counts nothing for a month with no income', () => {
    expect(incomeInMonth(incomes, '2026-12')).toBe(0)
  })

  it('reports the share of income kept', () => {
    expect(savingsRate(1000, 400)).toBe(0.6)
  })

  it('reports a negative rate when spending passes income', () => {
    expect(savingsRate(1000, 1200)).toBe(-0.2)
  })

  it('says nothing when there is no income', () => {
    expect(savingsRate(0, 400)).toBeNull()
  })
})
