import type { Bill, BillPayment, Budget, Transaction } from '../data/types'
import { EXPENSE_CATEGORIES, RELIEFS } from '../data/labels'
import { formatMonth } from './months'

export function incomeInMonth(transactions: Transaction[], month: string): number {
  let total = 0
  for (const transaction of transactions) {
    if (transaction.kind !== 'income') continue
    if (transaction.date.startsWith(month)) total += transaction.amount
  }
  return total
}

// The share of income kept. Null means there is no income to compare against.
export function savingsRate(income: number, spent: number): number | null {
  return income > 0 ? (income - spent) / income : null
}

export function spentInMonth(transactions: Transaction[], month: string): number {
  let total = 0
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue
    if (transaction.date.startsWith(month)) total += transaction.amount
  }
  return total
}

export function spentByCategory(transactions: Transaction[], month: string): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue
    if (!transaction.date.startsWith(month)) continue
    const category = transaction.category ?? 'lain'
    totals[category] = (totals[category] ?? 0) + transaction.amount
  }
  return totals
}

export interface SpendTrend {
  months: string[]
  series: { id: string; name: string }[]
  rows: { month: string; fullMonth: string; [category: string]: string | number }[]
}

// Largest categories become stacked slices; the rest share one "Lain-lain" slice.
export function spendTrend(
  transactions: Transaction[],
  months: string[],
  maxSeries = 4,
): SpendTrend {
  const byMonth = months.map((month) => spentByCategory(transactions, month))
  const totals = new Map<string, number>()
  for (const spent of byMonth) {
    for (const [id, amount] of Object.entries(spent)) {
      if (id === 'lain') continue
      totals.set(id, (totals.get(id) ?? 0) + amount)
    }
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1])
  const restIds = ranked.slice(maxSeries).map(([id]) => id)
  const series = ranked.slice(0, maxSeries).map(([id]) => ({
    id,
    name: EXPENSE_CATEGORIES.find((c) => c.id === id)?.name ?? id,
  }))
  const hasRest = restIds.length > 0 || byMonth.some((spent) => (spent.lain ?? 0) > 0)
  if (hasRest) series.push({ id: 'other', name: 'Lain-lain' })

  const rows = months.map((month, i) => {
    const row: SpendTrend['rows'][number] = { month: month.slice(5), fullMonth: formatMonth(month) }
    for (const item of series) {
      row[item.id] =
        item.id === 'other'
          ? restIds.reduce((sum, id) => sum + (byMonth[i][id] ?? 0), 0) + (byMonth[i].lain ?? 0)
          : (byMonth[i][item.id] ?? 0)
    }
    return row
  })
  return { months, series, rows }
}

export function monthlyBudgetTotal(budgets: Budget[], month: string): number {
  let total = 0
  for (const budget of budgets) {
    if (budget.month === month) total += budget.amount
  }
  return total
}

// A budget set once keeps applying until a later month overrides it.
export function carriedBudgets(budgets: Budget[], month: string): Budget[] {
  const latest = new Map<string, Budget>()
  for (const budget of budgets) {
    if (budget.month > month) continue
    const current = latest.get(budget.category)
    if (current === undefined || budget.month > current.month) {
      latest.set(budget.category, budget)
    }
  }
  return [...latest.values()].map((b) => ({ month, category: b.category, amount: b.amount }))
}

export function budgetLeft(budgets: Budget[], transactions: Transaction[], month: string): number {
  return monthlyBudgetTotal(budgets, month) - spentInMonth(transactions, month)
}

export function billTotals(
  bills: Bill[],
  payments: BillPayment[],
  month: string,
): { total: number; paid: number; unpaid: number } {
  const paidIds = new Set(payments.filter((p) => p.month === month).map((p) => p.billId))
  let total = 0
  let paid = 0
  for (const bill of bills) {
    total += bill.amount
    if (paidIds.has(bill.id)) paid += bill.amount
  }
  return { total, paid, unpaid: total - paid }
}

export interface ReliefTotal {
  id: string
  name: string
  spent: number
  cap: number
}

export function reliefTotals(transactions: Transaction[], year: string): ReliefTotal[] {
  const spent: Record<string, number> = {}
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue
    if (transaction.relief === null || !transaction.date.startsWith(year)) continue
    spent[transaction.relief] = (spent[transaction.relief] ?? 0) + transaction.amount
  }
  return RELIEFS.map((relief) => ({
    id: relief.id,
    name: relief.name,
    spent: Math.min(spent[relief.id] ?? 0, relief.cap),
    cap: relief.cap,
  }))
}
