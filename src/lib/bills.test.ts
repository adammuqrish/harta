import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Bill, BillPayment } from '../data/types'
import {
  billTransaction,
  billTransactionId,
  isBillTransaction,
  reconcileBillTransactions,
} from './bills'
import { spentByCategory } from './budget'

const internet: Bill = { id: 'b1', name: 'Internet', amount: 120, dueDay: 5 }
const endOfMonth: Bill = { id: 'b2', name: 'Sewa', amount: 900, dueDay: 31 }

describe('bills', () => {
  it('builds a stable id from bill and month', () => {
    expect(billTransactionId('b1', '2026-11')).toBe('bill-b1-2026-11')
  })

  it('makes an expense transaction with the bill name and amount', () => {
    const t = billTransaction(internet, '2026-11')
    expect(t).toEqual({
      id: 'bill-b1-2026-11',
      date: '2026-11-05',
      kind: 'expense',
      amount: 120,
      accountId: null,
      toAccountId: null,
      category: 'bil',
      note: 'Internet',
      relief: null,
    })
  })

  it('puts a paid bill under bil, not lain', () => {
    const out = reconcileBillTransactions({
      ...EMPTY_DATA,
      bills: [internet],
      billPayments: [{ billId: 'b1', month: '2026-11' }],
    })
    const spent = spentByCategory(out.transactions, '2026-11')

    expect(spent.bil).toBe(120)
    expect(spent.lain).toBeUndefined()
  })

  it('clamps a due day that does not exist in the month', () => {
    expect(billTransaction(endOfMonth, '2026-02').date).toBe('2026-02-28')
  })

  it('adds a missing transaction for an already-paid bill', () => {
    const payments: BillPayment[] = [{ billId: 'b1', month: '2026-11' }]
    const out = reconcileBillTransactions({
      ...EMPTY_DATA,
      bills: [internet],
      billPayments: payments,
    })
    expect(out.transactions.map((t) => t.id)).toEqual(['bill-b1-2026-11'])
  })

  it('leaves an existing generated transaction alone', () => {
    const t = billTransaction(internet, '2026-11')
    const out = reconcileBillTransactions({
      ...EMPTY_DATA,
      bills: [internet],
      billPayments: [{ billId: 'b1', month: '2026-11' }],
      transactions: [t],
    })
    expect(out.transactions).toEqual([t])
  })

  it('drops a bill transaction that has no matching paid tick', () => {
    const orphan = billTransaction(internet, '2026-11')
    const manual = { ...orphan, id: 't1', note: 'Nasi' }
    const out = reconcileBillTransactions({
      ...EMPTY_DATA,
      bills: [internet],
      billPayments: [],
      transactions: [orphan, manual],
    })
    expect(out.transactions.map((t) => t.id)).toEqual(['t1'])
  })

  it('recognises generated transactions so they cannot be deleted by hand', () => {
    expect(isBillTransaction('bill-b1-2026-11')).toBe(true)
    expect(isBillTransaction('t1')).toBe(false)
  })
})
