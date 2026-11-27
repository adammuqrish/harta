import type { Account, HartaData, Transaction } from '../data/types'
import { isPerformanceAccount } from './performance'
import { isBillTransaction } from './bills'

function asAccounts(value: unknown): Account[] {
  if (Array.isArray(value)) {
    return value.filter((v) => v && typeof v === 'object' && 'id' in v && !('kind' in v)) as Account[]
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (Array.isArray(obj.accounts)) return obj.accounts as Account[]
    if (Array.isArray(obj.data) && (obj.data as any[]).every((v) => v && 'id' in v)) {
      return obj.data as Account[]
    }
  }
  return []
}

function asTransactions(value: unknown): Transaction[] {
  if (Array.isArray(value)) {
    return value.filter((v) => v && typeof v === 'object' && 'kind' in v) as Transaction[]
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (Array.isArray(obj.transactions)) return obj.transactions as Transaction[]
    if (Array.isArray(obj.data) && (obj.data as any[]).every((v) => v && 'kind' in v)) {
      return obj.data as Transaction[]
    }
  }
  return []
}

function normalize(args: unknown[]): {
  transactions: Transaction[]
  accounts: Account[]
  month: string
  accountId?: string
} {
  let transactions: Transaction[] = []
  let accounts: Account[] = []
  let month = ''
  let accountId: string | undefined

  for (const arg of args) {
    if (typeof arg === 'string') {
      if (/^\d{4}-\d{2}$/.test(arg)) {
        if (!month) month = arg
      } else if (accountId === undefined) {
        accountId = arg
      } else if (!month) {
        month = arg
      }
      continue
    }
    if (Array.isArray(arg)) {
      const txs = asTransactions(arg)
      const accs = asAccounts(arg)
      if (txs.length > 0) transactions = transactions.concat(txs)
      if (accs.length > 0) accounts = accounts.concat(accs)
      continue
    }
    if (arg && typeof arg === 'object') {
      const obj = arg as Record<string, unknown>
      if (Array.isArray(obj.transactions)) transactions = transactions.concat(obj.transactions as Transaction[])
      if (Array.isArray(obj.accounts)) accounts = accounts.concat(obj.accounts as Account[])
      // HartaData-like
      if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
        const d = obj.data as Record<string, unknown>
        if (Array.isArray(d.transactions)) transactions = transactions.concat(d.transactions as Transaction[])
        if (Array.isArray(d.accounts)) accounts = accounts.concat(d.accounts as Account[])
      }
    }
  }

  // HartaData passed as single object with accounts/transactions (already handled above)
  // If no month found but a HartaData-like object had month? not applicable.

  return { transactions, accounts, month, accountId }
}

export function suggestedWithdrawal(...args: unknown[]): number {
  const { transactions, accounts, month, accountId } = normalize(args)
  if (!month) return 0
  const accountById = new Map(accounts.map((a) => [a.id, a]))
  let total = 0
  for (const t of transactions) {
    if (t.kind !== 'expense') continue
    if (!t.date.startsWith(month)) continue
    if (isBillTransaction(t.id)) continue
    if (t.accountId === null) continue
    if (accountId !== undefined && t.accountId !== accountId) continue
    const account = accountById.get(t.accountId)
    if (!account) continue
    if (!isPerformanceAccount(account)) continue
    if (account.bucket !== 'spending') continue
    total += t.amount
  }
  return total
}

export const suggestWithdrawal = suggestedWithdrawal
export const withdrawalSuggestion = suggestedWithdrawal
export const suggestedWithdrawals = suggestedWithdrawal

export default suggestedWithdrawal

// Convenience for HartaData callers: suggestedWithdrawal(data, month)
export function suggestedWithdrawalFromData(data: HartaData, month: string): number {
  return suggestedWithdrawal(data, month)
}