import type { Account, HartaData } from '../data/types'
import { accountValue } from './networth'
import { prevMonth } from './months'

export function defaultPerformance(category: Account['category']): boolean {
  return category === 'retirement' || category === 'fund'
}

export function isPerformanceAccount(account: Account): boolean {
  return account.performance ?? defaultPerformance(account.category)
}

export interface PerformanceRow {
  accountId: string
  name: string
  change: number
  contribution: number
  withdrawal: number
  gain: number
}

export interface PerformanceSummary {
  rows: PerformanceRow[]
  change: number
  contribution: number
  withdrawal: number
  gain: number
}

export function performanceForMonth(data: HartaData, month: string): PerformanceSummary {
  const previous = prevMonth(month)
  const rows: PerformanceRow[] = []
  for (const account of data.accounts) {
    if (!isPerformanceAccount(account)) continue
    if (account.archivedAt !== null && month >= account.archivedAt) continue
    let contribution = 0
    let withdrawal = 0
    for (const balance of data.balances) {
      if (balance.accountId === account.id && balance.month === month) {
        contribution += balance.contribution ?? 0
        withdrawal += balance.withdrawal ?? 0
      }
    }
    const hasPrevious = data.balances.some(
      (balance) => balance.accountId === account.id && balance.month <= previous,
    )
    // a first-ever balance is not a gain unless the funding is recorded
    if (!hasPrevious && contribution === 0) continue
    const change = accountValue(data, account, month) - accountValue(data, account, previous)
    rows.push({
      accountId: account.id,
      name: account.name,
      change,
      contribution,
      withdrawal,
      gain: change - contribution + withdrawal,
    })
  }
  const totals = rows.reduce(
    (sum, row) => ({
      change: sum.change + row.change,
      contribution: sum.contribution + row.contribution,
      withdrawal: sum.withdrawal + row.withdrawal,
      gain: sum.gain + row.gain,
    }),
    { change: 0, contribution: 0, withdrawal: 0, gain: 0 },
  )
  return { rows, ...totals }
}
