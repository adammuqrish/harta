import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Transaction } from '../data/types'
import { suggestedWithdrawal } from './withdrawal-suggestion'

const spendingPerf: Account = {
  id: 's', name: 'Spending', category: 'fund', liquid: true, zakat: false,
  performance: true, bucket: 'spending', archivedAt: null,
}
const savingPerf: Account = {
  id: 'v', name: 'Saving', category: 'fund', liquid: true, zakat: false,
  performance: true, bucket: 'saving', archivedAt: null,
}
const investmentPerf: Account = {
  id: 'i', name: 'Invest', category: 'fund', liquid: true, zakat: false,
  performance: true, bucket: 'investment', archivedAt: null,
}
const spendingNotPerf: Account = {
  id: 'n', name: 'Cash', category: 'cash', liquid: true, zakat: false,
  performance: false, bucket: 'spending', archivedAt: null,
}

function tx(partial: Partial<Transaction> & Pick<Transaction, 'id' | 'amount'>): Transaction {
  return {
    id: partial.id,
    date: partial.date ?? '2026-11-05',
    kind: partial.kind ?? 'expense',
    amount: partial.amount,
    accountId: partial.accountId ?? 's',
    toAccountId: partial.toAccountId ?? null,
    category: partial.category ?? null,
    note: partial.note ?? '',
    relief: partial.relief ?? null,
  }
}

function data(accounts: Account[], transactions: Transaction[]) {
  return { ...EMPTY_DATA, accounts, transactions }
}

describe('withdrawal suggestion', () => {
  it('sums eligible daily expenses in the chosen month', () => {
    const transactions = [
      tx({ id: 'a', amount: 10 }),
      tx({ id: 'b', amount: 20, date: '2026-11-10' }),
    ]
    expect(suggestedWithdrawal(data([spendingPerf], transactions), '2026-11')).toBe(30)
  })

  it('excludes income, transfer, bill-prefixed and other buckets', () => {
    const transactions = [
      tx({ id: 'eligible', amount: 10 }),
      tx({ id: 'income', kind: 'income', amount: 5 }),
      tx({ id: 'transfer', kind: 'transfer', amount: 6, toAccountId: 'v' }),
      tx({ id: 'bill-abc-2026-11', amount: 7 }),
      tx({ id: 'saving', amount: 8, accountId: 'v' }),
      tx({ id: 'investment', amount: 9, accountId: 'i' }),
      tx({ id: 'notperf', amount: 4, accountId: 'n' }),
      tx({ id: 'othermonth', amount: 3, date: '2026-10-01' }),
    ]
    const accounts = [spendingPerf, savingPerf, investmentPerf, spendingNotPerf]
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11')).toBe(10)
  })
})