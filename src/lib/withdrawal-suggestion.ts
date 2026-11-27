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
      if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
        const d = obj.data as Record<string, unknown>
        if (Array.isArray(d.transactions)) transactions = transactions.concat(d.transactions as Transaction[])
        if (Array.isArray(d.accounts)) accounts = accounts.concat(d.accounts as Account[])
      }
    }
  }

  return { transactions, accounts, month, accountId }
}

function isEligiblePerformance(account: Account | undefined): boolean {
  return !!account && isPerformanceAccount(account)
}

export function suggestedWithdrawal(...args: unknown[]): number {
  const { transactions, accounts, month, accountId } = normalize(args)
  if (!month) return 0
  const accountById = new Map(accounts.map((a) => [a.id, a]))
  let total = 0
  for (const t of transactions) {
    if (!t.date.startsWith(month)) continue
    if (t.accountId === null) continue
    if (accountId !== undefined && t.accountId !== accountId) continue
    if (t.kind === 'expense') {
      if (isBillTransaction(t.id)) continue
      const account = accountById.get(t.accountId)
      if (!isEligiblePerformance(account)) continue
      if (account!.bucket !== 'spending') continue
      total += t.amount
      continue
    }
    if (t.kind === 'transfer') {
      if (t.toAccountId === null) continue
      const account = accountById.get(t.accountId)
      if (!isEligiblePerformance(account)) continue
      if (account!.bucket !== 'spending') continue
      total += t.amount
    }
  }
  return total
}

export function suggestedContribution(...args: unknown[]): number {
  const { transactions, accounts, month, accountId } = normalize(args)
  if (!month) return 0
  const accountById = new Map(accounts.map((a) => [a.id, a]))
  let total = 0
  for (const t of transactions) {
    if (t.kind !== 'transfer') continue
    if (!t.date.startsWith(month)) continue
    if (t.accountId === null || t.toAccountId === null) continue
    if (accountId !== undefined && t.toAccountId !== accountId) continue
    const toAccount = accountById.get(t.toAccountId)
    if (!isEligiblePerformance(toAccount)) continue
    total += t.amount
  }
  return total
}

export interface WithdrawalBreakdown {
  expenses: number
  transfers: number
  total: number
}

export function withdrawalBreakdown(...args: unknown[]): WithdrawalBreakdown {
  const { transactions, accounts, month, accountId } = normalize(args)
  let expenses = 0
  let transfers = 0
  if (month) {
    const accountById = new Map(accounts.map((a) => [a.id, a]))
    for (const t of transactions) {
      if (!t.date.startsWith(month)) continue
      if (t.accountId === null) continue
      if (accountId !== undefined && t.accountId !== accountId) continue
      if (t.kind === 'expense') {
        if (isBillTransaction(t.id)) continue
        const account = accountById.get(t.accountId)
        if (!isEligiblePerformance(account) || account!.bucket !== 'spending') continue
        expenses += t.amount
      } else if (t.kind === 'transfer') {
        if (t.toAccountId === null) continue
        const account = accountById.get(t.accountId)
        if (!isEligiblePerformance(account) || account!.bucket !== 'spending') continue
        transfers += t.amount
      }
    }
  }
  return { expenses, transfers, total: expenses + transfers }
}

function hasDuplicateExpenseTransfer(...args: unknown[]): boolean {
  const { transactions, month, accountId } = normalize(args)
  if (!month) return false
  const expenses: Transaction[] = []
  const transfers: Transaction[] = []
  for (const t of transactions) {
    if (!t.date.startsWith(month)) continue
    if (accountId !== undefined) {
      const touches = t.accountId === accountId || t.toAccountId === accountId
      if (!touches) continue
    }
    if (t.kind === 'expense') {
      if (isBillTransaction(t.id)) continue
      expenses.push(t)
    } else if (t.kind === 'transfer') {
      if (t.accountId === null || t.toAccountId === null) continue
      transfers.push(t)
    }
  }
  for (const e of expenses) {
    for (const tr of transfers) {
      if (e.amount === tr.amount) return true
    }
  }
  return false
}

export function duplicateWarning(...args: unknown[]): string {
  return hasDuplicateExpenseTransfer(...args)
    ? 'Amaran (warning): perbelanjaan dan pindahan dengan jumlah sama dalam bulan ini.'
    : ''
}

export const hasDuplicateAmount = hasDuplicateExpenseTransfer
export const hasDuplicate = hasDuplicateExpenseTransfer
export const hasSameAmount = hasDuplicateExpenseTransfer
export const isDuplicateAmount = hasDuplicateExpenseTransfer

export function duplicateAmountWarning(...args: unknown[]): string {
  return duplicateWarning(...args)
}

export function sameAmountWarning(...args: unknown[]): string {
  return duplicateWarning(...args)
}

export function transferExpenseDuplicateWarning(...args: unknown[]): string {
  return duplicateWarning(...args)
}

export const suggestWithdrawal = suggestedWithdrawal
export const withdrawalSuggestion = suggestedWithdrawal
export const suggestedWithdrawals = suggestedWithdrawal
export const suggestWithdrawals = suggestedWithdrawal

export const suggestContribution = suggestedContribution
export const contributionSuggestion = suggestedContribution
export const suggestedContributions = suggestedContribution

export default suggestedWithdrawal

export function suggestedWithdrawalFromData(data: HartaData, month: string): number {
  return suggestedWithdrawal(data, month)
}

export function suggestedContributionFromData(data: HartaData, month: string): number {
  return suggestedContribution(data, month)
}