import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Transaction } from '../data/types'
import {
  suggestedWithdrawal,
  suggestedContribution,
  duplicateWarning,
  withdrawalBreakdown,
} from './withdrawal-suggestion'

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

const moneyPerf: Account = {
  id: 'money', name: 'Money+', category: 'cash', liquid: true, zakat: false,
  performance: true, bucket: 'spending', archivedAt: null,
}
const goPerf: Account = {
  id: 'go', name: 'Go+', category: 'cash', liquid: true, zakat: false,
  performance: true, bucket: 'spending', archivedAt: null,
}

function tx(partial: Partial<Transaction> & Pick<Transaction, 'id' | 'amount'>): Transaction {
  return {
    id: partial.id,
    date: partial.date ?? '2026-11-05',
    kind: partial.kind ?? 'expense',
    amount: partial.amount,
    accountId: partial.accountId !== undefined ? partial.accountId : 's',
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

  it('excludes income, bill-prefixed and other buckets', () => {
    const transactions = [
      tx({ id: 'eligible', amount: 10 }),
      tx({ id: 'income', kind: 'income', amount: 5 }),
      tx({ id: 'bill-abc-2026-11', amount: 7 }),
      tx({ id: 'saving', amount: 8, accountId: 'v' }),
      tx({ id: 'investment', amount: 9, accountId: 'i' }),
      tx({ id: 'notperf', amount: 4, accountId: 'n' }),
      tx({ id: 'othermonth', amount: 3, date: '2026-10-01' }),
    ]
    const accounts = [spendingPerf, savingPerf, investmentPerf, spendingNotPerf]
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11')).toBe(10)
  })

  it('Money+ expense 211 + transfer-out 211 gives withdrawal 422', () => {
    const transactions = [
      tx({ id: 'e1', amount: 211, accountId: 'money' }),
      tx({ id: 't1', kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11', 'money')).toBe(422)
    const breakdown = withdrawalBreakdown(data(accounts, transactions), '2026-11', 'money')
    expect(breakdown.expenses).toBe(211)
    expect(breakdown.transfers).toBe(211)
    expect(breakdown.total).toBe(422)
  })

  it('GO+ transfer-in 211 gives contribution 211', () => {
    const transactions = [
      tx({ id: 't1', kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    expect(suggestedContribution(data(accounts, transactions), '2026-11', 'go')).toBe(211)
  })

  it('no double-counting across accounts', () => {
    const transactions = [
      tx({ id: 'e1', amount: 211, accountId: 'money' }),
      tx({ id: 't1', kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    // transfer counts once as withdrawal (from money) and once as contribution (to go)
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11')).toBe(422)
    expect(suggestedContribution(data(accounts, transactions), '2026-11')).toBe(211)
    // GO+ itself has no expense, so no withdrawal
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11', 'go')).toBe(0)
  })

  it('only transfer transactions with valid accountId/toAccountId count', () => {
    const transactions = [
      tx({ id: 't1', kind: 'transfer', amount: 10, accountId: null as any, toAccountId: 'go' }),
      tx({ id: 't2', kind: 'transfer', amount: 20, accountId: 'money', toAccountId: null }),
      tx({ id: 't3', kind: 'transfer', amount: 30, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    expect(suggestedContribution(data(accounts, transactions), '2026-11', 'go')).toBe(30)
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11', 'money')).toBe(30)
  })

  it('contribution may apply to any performance account receiving a transfer', () => {
    const savingPerfAccount: Account = { id: 'save', name: 'Save', category: 'fund', liquid: true, zakat: false, performance: true, bucket: 'saving', archivedAt: null }
    const transactions = [
      tx({ id: 't1', kind: 'transfer', amount: 50, accountId: 'money', toAccountId: 'save' }),
    ]
    const accounts = [moneyPerf, savingPerfAccount]
    expect(suggestedContribution(data(accounts, transactions), '2026-11', 'save')).toBe(50)
  })

  it('warning fires for same-amount expense and transfer', () => {
    const transactions = [
      tx({ id: 'e1', amount: 211, accountId: 'money' }),
      tx({ id: 't1', kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    expect(duplicateWarning(data(accounts, transactions), '2026-11', 'money')).toBeTruthy()
  })

  it('warning does not fire when amounts differ', () => {
    const transactions = [
      tx({ id: 'e1', amount: 211, accountId: 'money' }),
      tx({ id: 't1', kind: 'transfer', amount: 100, accountId: 'money', toAccountId: 'go' }),
    ]
    const accounts = [moneyPerf, goPerf]
    expect(duplicateWarning(data(accounts, transactions), '2026-11', 'money')).toBe('')
  })

  it('excludes non-performance and non-spending for withdrawal transfer-out', () => {
    const transactions = [
      tx({ id: 't1', kind: 'transfer', amount: 9, accountId: 'i', toAccountId: 'v' }),
    ]
    const accounts = [investmentPerf, savingPerf]
    expect(suggestedWithdrawal(data(accounts, transactions), '2026-11')).toBe(0)
  })
})