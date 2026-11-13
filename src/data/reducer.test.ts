import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from './types'
import type { Account } from './types'
import { reduceHarta } from './reducer'

const acc: Account = { id: 'a1', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }

describe('reduceHarta', () => {
  it('setBalance inserts a new row', () => {
    const out = reduceHarta(
      { ...EMPTY_DATA, accounts: [acc] },
      { type: 'setBalance', accountId: 'a1', month: '2026-11', amount: 500 },
    )
    expect(out.balances).toEqual([{ accountId: 'a1', month: '2026-11', amount: 500 }])
  })

  it('setBalance overwrites the same month instead of duplicating', () => {
    const start = {
      ...EMPTY_DATA,
      accounts: [acc],
      balances: [{ accountId: 'a1', month: '2026-11', amount: 500 }],
    }
    const out = reduceHarta(start, { type: 'setBalance', accountId: 'a1', month: '2026-11', amount: 900 })
    expect(out.balances).toEqual([{ accountId: 'a1', month: '2026-11', amount: 900 }])
  })

  it('addAccount appends and does not mutate input', () => {
    const start = { ...EMPTY_DATA }
    const out = reduceHarta(start, { type: 'addAccount', account: acc })
    expect(out.accounts).toEqual([acc])
    expect(start.accounts).toEqual([])
  })

  it('archiveAccount keeps balances and sets archivedAt', () => {
    const start = {
      ...EMPTY_DATA,
      accounts: [acc],
      balances: [{ accountId: 'a1', month: '2026-11', amount: 500 }],
    }
    const out = reduceHarta(start, { type: 'archiveAccount', id: 'a1', month: '2026-12' })
    expect(out.accounts[0].archivedAt).toBe('2026-12')
    expect(out.balances).toHaveLength(1)
  })

  it('updateSettings merges the patch', () => {
    const out = reduceHarta(EMPTY_DATA, { type: 'updateSettings', patch: { monthlySpend: 3500 } })
    expect(out.settings.monthlySpend).toBe(3500)
    expect(out.settings.haulStart).toBeNull()
  })

  it('replaceAll returns the new data', () => {
    const out = reduceHarta(EMPTY_DATA, {
      type: 'replaceAll',
      data: { ...EMPTY_DATA, accounts: [acc] },
    })
    expect(out.accounts).toHaveLength(1)
  })

  it('addGoal appends a goal', () => {
    const out = reduceHarta(EMPTY_DATA, {
      type: 'addGoal',
      goal: { id: 'g1', name: 'RM 1 juta', target: 1000000, targetDate: '2035-01-01' },
    })
    expect(out.goals).toHaveLength(1)
  })

  it('removeGoal drops it by id', () => {
    const start = {
      ...EMPTY_DATA,
      goals: [{ id: 'g1', name: 'RM 1 juta', target: 1000000, targetDate: '2035-01-01' }],
    }
    expect(reduceHarta(start, { type: 'removeGoal', id: 'g1' }).goals).toHaveLength(0)
  })

  it('addExpense appends an expense', () => {    const out = reduceHarta(EMPTY_DATA, {
      type: 'addExpense',
      expense: { id: 'e1', date: '2026-11-13', amount: 12.5, category: 'makan', note: 'Nasi', relief: null },
    })
    expect(out.expenses).toHaveLength(1)
  })

  it('removeExpense drops it by id', () => {
    const start = {
      ...EMPTY_DATA,
      expenses: [
        { id: 'e1', date: '2026-11-13', amount: 12.5, category: 'makan', note: 'Nasi', relief: null },
      ],
    }
    expect(reduceHarta(start, { type: 'removeExpense', id: 'e1' }).expenses).toHaveLength(0)
  })

  it('setBudget replaces the amount for the same month and category', () => {
    const start = { ...EMPTY_DATA, budgets: [{ month: '2026-11', category: 'makan', amount: 300 }] }
    const out = reduceHarta(start, { type: 'setBudget', month: '2026-11', category: 'makan', amount: 500 })
    expect(out.budgets).toEqual([{ month: '2026-11', category: 'makan', amount: 500 }])
  })

  it('addBill appends and removeBill drops it', () => {    const withBill = reduceHarta(EMPTY_DATA, {
      type: 'addBill',
      bill: { id: 'b1', name: 'Internet', amount: 120, dueDay: 5 },
    })
    expect(withBill.bills).toHaveLength(1)
    expect(reduceHarta(withBill, { type: 'removeBill', id: 'b1' }).bills).toHaveLength(0)
  })

  it('toggleBillPaid marks a bill paid, then unpaid again', () => {
    const paid = reduceHarta(EMPTY_DATA, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' })
    expect(paid.billPayments).toEqual([{ billId: 'b1', month: '2026-11' }])
    const unpaid = reduceHarta(paid, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' })
    expect(unpaid.billPayments).toHaveLength(0)
  })

  it('addIncome appends and removeIncome drops it', () => {
    const added = reduceHarta(EMPTY_DATA, {
      type: 'addIncome',
      income: { id: 'i1', date: '2026-11-01', source: 'Gaji', amount: 3500 },
    })
    expect(added.incomes).toHaveLength(1)
    expect(reduceHarta(added, { type: 'removeIncome', id: 'i1' }).incomes).toHaveLength(0)
  })
})
