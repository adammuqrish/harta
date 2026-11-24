import { describe, expect, it } from 'vitest'
import { filterTransactions } from './lib/transaction-search'
import type { Transaction } from './data/types'

const tx = (note: string, amount: number): Transaction => ({
  id: note,
  date: '2026-11-15',
  kind: 'expense',
  amount,
  accountId: 'uuid-1',
  toAccountId: null,
  category: 'makan',
  note,
  relief: null,
})

describe('transaction search', () => {
  it('matches by name and by amount', () => {
    const rows = [tx('nasi', 12), tx('gaji', 5000)]
    expect(filterTransactions(rows, 'nasi', (id) => (id === 'uuid-1' ? 'Maybank' : ''))).toEqual([rows[0]])
    expect(filterTransactions(rows, '5000', () => '')).toEqual([rows[1]])
  })
})
