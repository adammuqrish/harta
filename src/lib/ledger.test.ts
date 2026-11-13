import { describe, expect, it } from 'vitest'
import type { Transaction } from '../data/types'
import { accountBalanceAt, netWorthAt, monthEnd } from './ledger'

const anchors = [{ accountId: 'bank', month: '2026-11', amount: 1000 }]

const tx = (
  id: string,
  date: string,
  kind: Transaction['kind'],
  amount: number,
  accountId: string | null,
  toAccountId: string | null = null,
): Transaction => ({ id, date, kind, amount, accountId, toAccountId, category: null, note: '', relief: null })

describe('ledger', () => {
  it('uses the typed balance when the month has one', () => {
    const balance = accountBalanceAt(anchors, [], 'bank', '2026-11-30')
    expect(balance).toBe(1000)
  })

  it('adds movements after the last typed balance', () => {
    const transactions = [
      tx('t1', '2026-12-03', 'income', 600, 'bank'),
      tx('t2', '2026-12-04', 'expense', 100, 'bank'),
    ]
    expect(accountBalanceAt(anchors, transactions, 'bank', '2026-12-31')).toBe(1500)
  })

  it('ignores movements inside a month that already has a typed balance', () => {
    const transactions = [tx('t1', '2026-11-05', 'expense', 300, 'bank')]
    expect(accountBalanceAt(anchors, transactions, 'bank', '2026-11-30')).toBe(1000)
  })

  it('carries the last typed balance forward when nothing moves', () => {
    expect(accountBalanceAt(anchors, [], 'bank', '2027-03-31')).toBe(1000)
  })

  it('moves money between accounts on a transfer', () => {
    const transactions = [tx('t1', '2026-12-02', 'transfer', 400, 'bank', 'go')]
    expect(accountBalanceAt(anchors, transactions, 'bank', '2026-12-31')).toBe(600)
    expect(accountBalanceAt(anchors, transactions, 'go', '2026-12-31')).toBe(400)
  })

  it('starts from zero when there is no typed balance and no history', () => {
    expect(accountBalanceAt([], [], 'go', '2026-12-31')).toBe(0)
  })

  it('ignores movements with no account, so they cannot corrupt a balance', () => {
    const transactions = [tx('t1', '2026-12-02', 'income', 500, null)]
    expect(accountBalanceAt(anchors, transactions, 'bank', '2026-12-31')).toBe(1000)
  })

  it('knows the last day of a month', () => {
    expect(monthEnd('2026-02')).toBe('2026-02-28')
    expect(monthEnd('2028-02')).toBe('2028-02-29')
    expect(monthEnd('2026-12')).toBe('2026-12-31')
  })

  it('totals the accounts to a net worth, subtracting debts', () => {
    const accounts = [
      { id: 'bank', category: 'cash' as const },
      { id: 'loan', category: 'debt' as const },
    ]
    const net = netWorthAt(accounts, [], [], '2026-12-31')
    expect(net).toBe(0)
  })
})
