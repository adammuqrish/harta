import { describe, expect, it } from 'vitest'
import type { Bill, BillPayment, Budget, Expense } from '../data/types'
import { billTotals, budgetLeft, carriedBudgets, reliefTotals, spentByCategory, spentInMonth } from './budget'

const expenses: Expense[] = [
  { id: 'e1', date: '2026-11-02', amount: 12, category: 'makan', note: 'Nasi lemak', relief: null },
  { id: 'e2', date: '2026-11-03', amount: 50, category: 'transport', note: 'Tol', relief: null },
  { id: 'e3', date: '2026-10-30', amount: 999, category: 'makan', note: 'Bulan lepas', relief: null },
  { id: 'e4', date: '2026-11-10', amount: 300, category: 'gaya', note: 'Kasut', relief: 'lifestyle' },
]

const budgets: Budget[] = [
  { month: '2026-11', category: 'makan', amount: 500 },
  { month: '2026-11', category: 'transport', amount: 200 },
]

const bills: Bill[] = [
  { id: 'b1', name: 'Internet', amount: 120, dueDay: 5 },
  { id: 'b2', name: 'Elektrik', amount: 80, dueDay: 20 },
]

const payments: BillPayment[] = [{ billId: 'b1', month: '2026-11' }]

describe('budget', () => {
  it('adds only this month', () => {
    expect(spentInMonth(expenses, '2026-11')).toBe(362)
  })

  it('groups spending by category', () => {
    expect(spentByCategory(expenses, '2026-11')).toEqual({ makan: 12, transport: 50, gaya: 300 })
  })

  it('subtracts spending from the budget', () => {
    expect(budgetLeft(budgets, expenses, '2026-11')).toBe(338)
  })

  it('goes negative when spending passes the budget', () => {
    const tight: Budget[] = [{ month: '2026-11', category: 'makan', amount: 100 }]
    expect(budgetLeft(tight, expenses, '2026-11')).toBe(-262)
  })

  it('treats a month with no budget as spending only', () => {
    expect(budgetLeft(budgets, expenses, '2026-12')).toBe(0)
  })

  it('carries last month budget into a new month', () => {
    const carried = carriedBudgets(budgets, '2026-12')
    expect(carried).toEqual([
      { month: '2026-12', category: 'makan', amount: 500 },
      { month: '2026-12', category: 'transport', amount: 200 },
    ])
  })

  it('does not carry a budget backwards', () => {
    expect(carriedBudgets(budgets, '2026-10')).toEqual([])
  })

  it('a month with its own budget overrides the carried one', () => {
    const withNew = [...budgets, { month: '2026-12', category: 'makan', amount: 300 }]
    const carried = carriedBudgets(withNew, '2026-12')
    expect(carried).toEqual([
      { month: '2026-12', category: 'makan', amount: 300 },
      { month: '2026-12', category: 'transport', amount: 200 },
    ])
  })

  it('splits bills into paid and unpaid', () => {
    expect(billTotals(bills, payments, '2026-11')).toEqual({ total: 200, paid: 120, unpaid: 80 })
  })

  it('counts a relief up to its cap', () => {
    const lifestyle = reliefTotals(expenses, '2026').find((r) => r.id === 'lifestyle')
    expect(lifestyle?.spent).toBe(300)
    expect(lifestyle?.cap).toBe(2500)
  })

  it('caps the counted relief', () => {
    const big: Expense[] = [
      { id: 'x', date: '2026-03-01', amount: 9000, category: 'gaya', note: '', relief: 'lifestyle' },
    ]
    const lifestyle = reliefTotals(big, '2026').find((r) => r.id === 'lifestyle')
    expect(lifestyle?.spent).toBe(2500)
  })

  it('ignores expenses outside the year', () => {
    expect(reliefTotals(expenses, '2025').every((r) => r.spent === 0)).toBe(true)
  })
})
