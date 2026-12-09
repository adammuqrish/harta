import type { HartaData, Transaction } from '../data/types'
import { isPerformanceAccount } from './performance'
import { isBillTransaction } from './bills'

function isSpendingPerformance(account: HartaData['accounts'][number] | undefined): boolean {
  return !!account && isPerformanceAccount(account) && account.bucket === 'spending'
}

export function suggestedWithdrawal(data: HartaData, month: string, accountId?: string): number {
  const accounts = new Map(data.accounts.map((a) => [a.id, a]))
  let total = 0
  for (const t of data.transactions) {
    if (!t.date.startsWith(month) || t.accountId === null) continue
    if (accountId !== undefined && t.accountId !== accountId) continue
    if (t.kind === 'expense' && !isBillTransaction(t.id)) {
      if (isSpendingPerformance(accounts.get(t.accountId))) total += t.amount
    } else if (t.kind === 'transfer' && t.toAccountId !== null) {
      if (isSpendingPerformance(accounts.get(t.accountId))) total += t.amount
    }
  }
  return total
}

export function suggestedContribution(data: HartaData, month: string, accountId?: string): number {
  const accounts = new Map(data.accounts.map((a) => [a.id, a]))
  let total = 0
  for (const t of data.transactions) {
    if (t.kind !== 'transfer' || !t.date.startsWith(month)) continue
    if (t.accountId === null || t.toAccountId === null) continue
    if (accountId !== undefined && t.toAccountId !== accountId) continue
    const to = accounts.get(t.toAccountId)
    if (to !== undefined && isPerformanceAccount(to)) total += t.amount
  }
  return total
}

export interface WithdrawalBreakdown {
  expenses: number
  transfers: number
  total: number
}

export function withdrawalBreakdown(data: HartaData, month: string, accountId?: string): WithdrawalBreakdown {
  const accounts = new Map(data.accounts.map((a) => [a.id, a]))
  let expenses = 0
  let transfers = 0
  for (const t of data.transactions) {
    if (!t.date.startsWith(month) || t.accountId === null) continue
    if (accountId !== undefined && t.accountId !== accountId) continue
    if (t.kind === 'expense' && !isBillTransaction(t.id)) {
      if (isSpendingPerformance(accounts.get(t.accountId))) expenses += t.amount
    } else if (t.kind === 'transfer' && t.toAccountId !== null) {
      if (isSpendingPerformance(accounts.get(t.accountId))) transfers += t.amount
    }
  }
  return { expenses, transfers, total: expenses + transfers }
}

function hasDuplicateExpenseTransfer(data: HartaData, month: string, accountId?: string): boolean {
  const expenses: Transaction[] = []
  const transfers: Transaction[] = []
  for (const t of data.transactions) {
    if (!t.date.startsWith(month)) continue
    if (accountId !== undefined && t.accountId !== accountId && t.toAccountId !== accountId) continue
    if (t.kind === 'expense' && !isBillTransaction(t.id)) {
      expenses.push(t)
    } else if (t.kind === 'transfer' && t.accountId !== null && t.toAccountId !== null) {
      transfers.push(t)
    }
  }
  return expenses.some((e) => transfers.some((tr) => e.amount === tr.amount))
}

export function duplicateWarning(data: HartaData, month: string, accountId?: string): string {
  return hasDuplicateExpenseTransfer(data, month, accountId)
    ? 'Amaran (warning): perbelanjaan dan pindahan dengan jumlah sama dalam bulan ini.'
    : ''
}
