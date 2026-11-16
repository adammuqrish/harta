import type { Account, Category, HartaData } from '../data/types'
import { prevMonth } from './months'

// Balances are only ever what the owner typed. Transactions belong to the spending module
// and never change these numbers.
export function accountValue(data: HartaData, account: Account, month: string): number {
  if (account.archivedAt !== null && month >= account.archivedAt) return 0
  let best: { month: string; amount: number } | null = null
  for (const b of data.balances) {
    if (b.accountId !== account.id || b.month > month) continue
    if (best === null || b.month > best.month) best = b
  }
  return best === null ? 0 : best.amount
}

export function lastUpdated(data: HartaData): string | null {
  let latest: string | null = null
  for (const b of data.balances) {
    if (latest === null || b.month > latest) latest = b.month
  }
  return latest
}

export function networthAt(data: HartaData, month: string): number {
  let total = 0
  for (const account of data.accounts) {
    const value = accountValue(data, account, month)
    total += account.category === 'debt' ? -value : value
  }
  return total
}

export function networthSeries(data: HartaData, months: string[]): number[] {
  return months.map((month) => networthAt(data, month))
}

export function latestMonth(data: HartaData): string | null {
  let latest: string | null = null
  for (const b of data.balances) {
    if (latest === null || b.month > latest) latest = b.month
  }
  return latest
}

export function firstMonth(data: HartaData): string | null {
  let first: string | null = null
  for (const b of data.balances) {
    if (first === null || b.month < first) first = b.month
  }
  return first
}

export function monthOverMonth(data: HartaData, month: string): number | null {
  const previous = prevMonth(month)
  const hasHistory = data.balances.some((b) => b.month <= previous)
  if (!hasHistory) return null
  return networthAt(data, month) - networthAt(data, previous)
}

export function categoryTotals(data: HartaData, month: string): Record<Category, number> {
  const totals: Record<Category, number> = { retirement: 0, fund: 0, cash: 0, debt: 0 }
  for (const account of data.accounts) {
    const value = accountValue(data, account, month)
    totals[account.category] += account.category === 'debt' ? -value : value
  }
  return totals
}
