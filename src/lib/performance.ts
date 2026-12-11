import type { Account, HartaData } from '../data/types'
import { accountValue } from './networth'
import { prevMonth } from './months'

export function defaultPerformance(category: Account['category']): boolean {
  return category === 'retirement' || category === 'fund'
}

export function isPerformanceAccount(account: Account): boolean {
  return account.performance ?? defaultPerformance(account.category)
}

// Retirement accounts and funds kept as savings (ASB) pay profit once a year.
export function isAnnualAccount(account: Account): boolean {
  return account.category === 'retirement' || (account.category === 'fund' && account.bucket === 'saving')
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

export interface ReviewRow {
  accountId: string
  name: string
  balance: number
  previous: number
  contribution: number
  withdrawal: number
  gain: number | null
  percent: number | null
  hasBalance: boolean
  hasBaseline?: boolean
}

export interface ReviewSummary {
  rows: ReviewRow[]
  totals: {
    gain: number
    contributions: number
    withdrawals: number
    previous: number
    percent: number | null
  }
}

export interface AnnualSummary {
  rows: ReviewRow[]
  totals: {
    gain: number | null
    contributions: number
    withdrawals: number
    previous: number
    percent: number | null
  }
}

function sumReviewRows(rows: ReviewRow[]): ReviewSummary['totals'] {
  const totals = rows.reduce(
    (sum, row) => ({
      gain: sum.gain + (row.gain ?? 0),
      contributions: sum.contributions + row.contribution,
      withdrawals: sum.withdrawals + row.withdrawal,
      previous: sum.previous + row.previous,
    }),
    { gain: 0, contributions: 0, withdrawals: 0, previous: 0 },
  )
  return { ...totals, percent: totals.previous > 0 ? totals.gain / totals.previous : null }
}

export function reviewPerformance(data: HartaData, month: string): ReviewSummary {
  const previous = prevMonth(month)
  const rows: ReviewRow[] = []
  for (const account of data.accounts) {
    if (account.category === 'debt' || account.bucket === 'spending') continue
    if (isAnnualAccount(account)) continue
    if (account.bucket !== 'investment' && !isPerformanceAccount(account)) continue
    if (account.archivedAt !== null && month >= account.archivedAt) continue
    const hasBalance = data.balances.some((balance) => balance.accountId === account.id)
    let contribution = 0
    let withdrawal = 0
    for (const balance of data.balances) {
      if (balance.accountId !== account.id || balance.month !== month) continue
      contribution += balance.contribution ?? 0
      withdrawal += balance.withdrawal ?? 0
    }
    const balance = accountValue(data, account, month)
    const previousBalance = accountValue(data, account, previous)
    const change = balance - previousBalance
    const gain = hasBalance ? change - contribution + withdrawal : 0
    rows.push({
      accountId: account.id,
      name: account.name,
      balance,
      previous: previousBalance,
      contribution,
      withdrawal,
      gain,
      percent: previousBalance > 0 ? gain / previousBalance : null,
      hasBalance,
    })
  }
  return { rows, totals: sumReviewRows(rows) }
}

export function allTimePerformance(data: HartaData, month: string): ReviewSummary {
  const rows: ReviewRow[] = []
  for (const account of data.accounts) {
    if (account.category === 'debt' || account.bucket === 'spending') continue
    if (isAnnualAccount(account)) continue
    if (!(account.bucket === 'investment' || (account.bucket === 'saving' && isPerformanceAccount(account)))) continue
    if (account.archivedAt !== null && month >= account.archivedAt) continue
    const balances = data.balances.filter(
      (balance) => balance.accountId === account.id && balance.month <= month,
    )
    if (balances.length === 0) continue
    let first = balances[0]
    for (const balance of balances) {
      if (balance.month < first.month) first = balance
    }
    let contribution = 0
    let withdrawal = 0
    // the first row's closing balance already includes that month's flows
    for (const balance of balances) {
      if (balance.month <= first.month) continue
      contribution += balance.contribution ?? 0
      withdrawal += balance.withdrawal ?? 0
    }
    const firstBalance = first.amount
    const latest = accountValue(data, account, month)
    const gain = latest - firstBalance - contribution + withdrawal
    rows.push({
      accountId: account.id,
      name: account.name,
      balance: latest,
      previous: firstBalance,
      contribution,
      withdrawal,
      gain,
      percent: firstBalance > 0 ? gain / firstBalance : null,
      hasBalance: true,
    })
  }
  return { rows, totals: sumReviewRows(rows) }
}

export function annualPerformance(data: HartaData, month: string): AnnualSummary {
  const year = month.slice(0, 4)
  const january = `${year}-01`
  const previousDecember = `${Number(year) - 1}-12`
  const rows: ReviewRow[] = []
  for (const account of data.accounts) {
    if (!isAnnualAccount(account)) continue
    if (account.archivedAt !== null && month >= account.archivedAt) continue
    const balances = data.balances.filter((balance) => balance.accountId === account.id)
    let contribution = 0
    let withdrawal = 0
    for (const balance of balances) {
      if (balance.month < january || balance.month > month) continue
      contribution += balance.contribution ?? 0
      withdrawal += balance.withdrawal ?? 0
    }
    const balance = accountValue(data, account, month)
    const previousBalance = accountValue(data, account, previousDecember)
    const hasBaseline = balances.some((balance) => balance.month <= previousDecember)
    const gain = hasBaseline ? balance - previousBalance - contribution + withdrawal : null
    rows.push({
      accountId: account.id,
      name: account.name,
      balance,
      previous: previousBalance,
      contribution,
      withdrawal,
      gain,
      percent: gain !== null && previousBalance > 0 ? gain / previousBalance : null,
      hasBalance: balances.length > 0,
      hasBaseline,
    })
  }
  const totals = rows.reduce(
    (sum, row) => ({
      contributions: sum.contributions + row.contribution,
      withdrawals: sum.withdrawals + row.withdrawal,
      previous: sum.previous + row.previous,
      gain: row.gain === null ? null : sum.gain === null ? row.gain : sum.gain + row.gain,
    }),
    { gain: 0 as number | null, contributions: 0, withdrawals: 0, previous: 0 },
  )
  return {
    rows,
    totals: {
      ...totals,
      percent: totals.gain !== null && totals.previous > 0 ? totals.gain / totals.previous : null,
    },
  }
}
