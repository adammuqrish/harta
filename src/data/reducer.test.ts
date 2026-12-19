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

  it('updateTransaction replaces the row with the same id and ignores unknown ids', () => {
    const start = { ...EMPTY_DATA, transactions: [expense] }
    const updated = { ...expense, amount: 20, note: 'Nasi kerabu' }
    expect(reduceHarta(start, { type: 'updateTransaction', transaction: updated }).transactions).toEqual([updated])
    expect(
      reduceHarta(start, { type: 'updateTransaction', transaction: { ...updated, id: 'nope' } }).transactions,
    ).toEqual([expense])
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

  it('adds a pot at the end of the order', () => {
    const out = reduceHarta(EMPTY_DATA, {
      type: 'addPot', pot: { id: 'p1', name: 'Hadiah', target: 300, order: 3 },
    })
    expect(out.pots).toEqual([{ id: 'p1', name: 'Hadiah', target: 300, order: 3 }])
  })

  it('removes a pot', () => {
    const start = {
      ...EMPTY_DATA,
      pots: [{ id: 'p1', name: 'Hadiah', target: 300, order: 0 }],
    }
    expect(reduceHarta(start, { type: 'removePot', id: 'p1' }).pots).toEqual([])
  })

  it('sets a pot target without changing its order', () => {
    const start = {
      ...EMPTY_DATA,
      pots: [{ id: 'p1', name: 'Hadiah', target: 300, order: 0 }],
    }
    expect(reduceHarta(start, { type: 'setPotTarget', id: 'p1', target: 500 }).pots[0]).toEqual({
      id: 'p1', name: 'Hadiah', target: 500, order: 0,
    })
  })

  it('moves a pot up and renumbers the order', () => {
    const start = {
      ...EMPTY_DATA,
      pots: [
        { id: 'a', name: 'A', target: 1, order: 0 },
        { id: 'b', name: 'B', target: 1, order: 1 },
      ],
    }
    const out = reduceHarta(start, { type: 'movePot', id: 'b', direction: -1 })
    expect(out.pots.map((p) => p.id)).toEqual(['b', 'a'])
    expect(out.pots.map((p) => p.order)).toEqual([0, 1])
  })

  it('updateAccount can clear a bucket when the form selects none', () => {
    const existing = { ...acc, bucket: 'saving' as const }
    const start = { ...EMPTY_DATA, accounts: [existing] }
    const formBucket = ''
    const account = { ...existing, name: acc.name, ...(formBucket === '' ? {} : { bucket: formBucket as 'saving' }) }
    const out = reduceHarta(start, { type: 'updateAccount', account, clearBucket: true })
    expect(out.accounts[0].bucket).toBeUndefined()
  })
})

describe('bill undo', () => {
  it('restores paid months after removing and re-adding a bill', () => {
    const bill = { id: 'b1', name: 'Internet', amount: 120, dueDay: 5 }
    const start = {
      ...EMPTY_DATA,
      bills: [bill],
      billPayments: [
        { billId: 'b1', month: '2026-10' },
        { billId: 'b1', month: '2026-11' },
      ],
      transactions: [
        { id: 'bill-b1-2026-10', date: '2026-10-05', kind: 'expense' as const, amount: 120, accountId: null, toAccountId: null, category: 'bil', note: 'Internet', relief: null },
        { id: 'bill-b1-2026-11', date: '2026-11-05', kind: 'expense' as const, amount: 120, accountId: null, toAccountId: null, category: 'bil', note: 'Internet', relief: null },
      ],
    }
    const removed = reduceHarta(start, { type: 'removeBill', id: 'b1' })
    expect(removed.billPayments).toEqual([])
    expect(removed.transactions).toEqual([])
    let restored = reduceHarta(removed, { type: 'addBill', bill })
    for (const month of ['2026-10', '2026-11']) {
      restored = reduceHarta(restored, { type: 'toggleBillPaid', billId: 'b1', month })
    }
    expect(restored.billPayments).toEqual(start.billPayments)
    expect(restored.transactions.map((t) => t.id).sort()).toEqual(start.transactions.map((t) => t.id).sort())
  })
})
