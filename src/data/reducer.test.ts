import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from './types'
import type { Account, Transaction } from './types'
import { reduceHarta } from './reducer'
import { spentInMonth } from '../lib/budget'

const acc: Account = { id: 'a1', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }

const expense: Transaction = {
  id: 't1',
  date: '2026-11-13',
  kind: 'expense',
  amount: 12.5,
  accountId: 'a1',
  toAccountId: null,
  category: 'makan',
  note: 'Nasi',
  relief: null,
}

describe('reduceHarta', () => {
  it('setBalance inserts a new row', () => {
    const out = reduceHarta(
      { ...EMPTY_DATA, accounts: [acc] },
      { type: 'setBalance', accountId: 'a1', month: '2026-11', amount: 500 },
    )
    expect(out.balances).toEqual([{ accountId: 'a1', month: '2026-11', amount: 500 }])
  })

  it('setBalance stores an optional contribution', () => {
    const out = reduceHarta(
      { ...EMPTY_DATA, accounts: [acc] },
      { type: 'setBalance', accountId: 'a1', month: '2026-11', amount: 11200, contribution: 1000 },
    )
    expect(out.balances[0]).toEqual({ accountId: 'a1', month: '2026-11', amount: 11200, contribution: 1000 })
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

  it('addTransaction appends and removeTransaction drops it', () => {
    const added = reduceHarta(EMPTY_DATA, { type: 'addTransaction', transaction: expense })
    expect(added.transactions).toHaveLength(1)
    expect(reduceHarta(added, { type: 'removeTransaction', id: 't1' }).transactions).toHaveLength(0)
  })

  it('setBudget replaces the amount for the same month and category', () => {
    const start = { ...EMPTY_DATA, budgets: [{ month: '2026-11', category: 'makan', amount: 300 }] }
    const out = reduceHarta(start, { type: 'setBudget', month: '2026-11', category: 'makan', amount: 500 })
    expect(out.budgets).toEqual([{ month: '2026-11', category: 'makan', amount: 500 }])
  })

  it('addBill appends and removeBill drops it', () => {
    const withBill = reduceHarta(EMPTY_DATA, {
      type: 'addBill',
      bill: { id: 'b1', name: 'Internet', amount: 120, dueDay: 5 },
    })
    expect(withBill.bills).toHaveLength(1)
    expect(reduceHarta(withBill, { type: 'removeBill', id: 'b1' }).bills).toHaveLength(0)
  })

  it('clearBudget removes the row so last month’s limit comes back', () => {
    const start = { ...EMPTY_DATA, budgets: [{ month: '2026-11', category: 'makan', amount: 0 }] }
    expect(reduceHarta(start, { type: 'clearBudget', month: '2026-11', category: 'makan' }).budgets).toEqual([])
  })

  const withInternet = {
    ...EMPTY_DATA,
    bills: [{ id: 'b1', name: 'Internet', amount: 120, dueDay: 5 }],
  }

  it('ticking a bill adds its transaction to spending', () => {
    const paid = reduceHarta(withInternet, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' })
    expect(paid.billPayments).toEqual([{ billId: 'b1', month: '2026-11' }])
    expect(paid.transactions.map((t) => t.id)).toEqual(['bill-b1-2026-11'])
    expect(spentInMonth(paid.transactions, '2026-11')).toBe(120)
  })

  it('unticking a bill removes only that month’s transaction', () => {
    const both = reduceHarta(
      reduceHarta(withInternet, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' }),
      { type: 'toggleBillPaid', billId: 'b1', month: '2026-12' },
    )
    expect(both.transactions).toHaveLength(2)
    const unpaid = reduceHarta(both, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' })
    expect(unpaid.transactions.map((t) => t.id)).toEqual(['bill-b1-2026-12'])
    expect(spentInMonth(unpaid.transactions, '2026-11')).toBe(0)
    expect(spentInMonth(unpaid.transactions, '2026-12')).toBe(120)
  })

  it('removing a bill removes all transactions it generated', () => {
    const paid = reduceHarta(
      reduceHarta(withInternet, { type: 'toggleBillPaid', billId: 'b1', month: '2026-11' }),
      { type: 'toggleBillPaid', billId: 'b1', month: '2026-12' },
    )
    const removed = reduceHarta(paid, { type: 'removeBill', id: 'b1' })
    expect(removed.transactions).toEqual([])
    expect(removed.billPayments).toEqual([])
  })
})
