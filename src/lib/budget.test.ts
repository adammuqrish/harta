import { describe, expect, it } from 'vitest'
import type { Bill, BillPayment, Budget, Transaction, TransactionKind } from '../data/types'
import {
  billTotals,
  budgetLeft,
  carriedBudgets,
  incomeInMonth,
  reliefTotals,
  savingsRate,
  spendTrend,
  spentByCategory,
  spentInMonth,
} from './budget'

function t(
  id: string,
  date: string,
  kind: TransactionKind,
  amount: number,
  category: string | null = null,
  relief: string | null = null,
): Transaction {
  return { id, date, kind, amount, accountId: 'a1', toAccountId: null, category, note: '', relief }
}

const expenses: Transaction[] = [
  t('e1', '2026-11-02', 'expense', 12, 'makan'),
  t('e2', '2026-11-03', 'expense', 50, 'transport'),
  t('e3', '2026-10-30', 'expense', 999, 'makan'),
  t('e4', '2026-11-10', 'expense', 300, 'gaya', 'lifestyle'),
]

const incomes: Transaction[] = [
  t('i1', '2026-11-01', 'income', 3500),
  t('i2', '2026-11-15', 'income', 39.48),
  t('i3', '2026-10-01', 'income', 3500),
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

describe('budget', () => {
  it('adds only this month, and only expenses', () => {
    expect(spentInMonth([...expenses, ...incomes], '2026-11')).toBe(362)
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
    expect(carriedBudgets(budgets, '2026-12')).toEqual([
      { month: '2026-12', category: 'makan', amount: 500 },
      { month: '2026-12', category: 'transport', amount: 200 },
    ])
  })

  it('does not carry a budget backwards', () => {
    expect(carriedBudgets(budgets, '2026-10')).toEqual([])
  })

  it('a month with its own budget overrides the carried one', () => {
    const withNew = [...budgets, { month: '2026-12', category: 'makan', amount: 300 }]
    expect(carriedBudgets(withNew, '2026-12')).toEqual([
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
    const big: Transaction[] = [t('x', '2026-03-01', 'expense', 9000, 'gaya', 'lifestyle')]
    const lifestyle = reliefTotals(big, '2026').find((r) => r.id === 'lifestyle')
    expect(lifestyle?.spent).toBe(2500)
  })

  it('ignores expenses outside the year', () => {
    expect(reliefTotals(expenses, '2025').every((r) => r.spent === 0)).toBe(true)
  })

  it('puts the largest categories in the trend and groups the rest', () => {
    const rows: Transaction[] = [
      t('a', '2026-11-01', 'expense', 80, 'makan'),
      t('b', '2026-12-01', 'expense', 100, 'makan'),
      t('c', '2026-11-02', 'expense', 20, 'gaya'),
      t('d', '2026-12-02', 'expense', 30, 'gaya'),
      t('e', '2026-11-03', 'expense', 7, 'transport'),
      t('f', '2026-12-03', 'expense', 3, 'lain'),
    ]
    const trend = spendTrend(rows, ['2026-11', '2026-12'], 1)
    expect(trend.series).toEqual([
      { id: 'makan', name: 'Makan' },
      { id: 'other', name: 'Lain-lain' },
    ])
    expect(trend.rows[0]).toMatchObject({ month: '11', makan: 80, other: 27 })
    expect(trend.rows[1]).toMatchObject({ month: '12', makan: 100, other: 33 })
  })

  it('has no series when nothing was spent in the window', () => {
    const trend = spendTrend([], ['2026-11', '2026-12'])
    expect(trend.series).toEqual([])
    expect(trend.rows).toHaveLength(2)
  })

  it('keeps every month in the window, including empty ones', () => {
    const trend = spendTrend([t('a', '2026-11-01', 'expense', 10, 'makan')], ['2026-11', '2026-12'])
    expect(trend.rows[1]).toMatchObject({ month: '12', makan: 0 })
  })
})
