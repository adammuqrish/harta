import type { Bill, BillPayment, Budget, Transaction } from '../data/types'
import { RELIEFS } from '../data/labels'

export function incomeInRange(transactions: Transaction[], start: string, end: string): number {
  let total = 0
  for (const transaction of transactions) {
    if (transaction.kind !== 'income') continue
    if (transaction.date >= start && transaction.date <= end) total += transaction.amount
  }
  return total
}

// The share of income kept. Null means there is no income to compare against.
export function savingsRate(income: number, spent: number): number | null {
  return income > 0 ? (income - spent) / income : null
}

export function spentInRange(transactions: Transaction[], start: string, end: string): number {
  let total = 0
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue
    if (transaction.date >= start && transaction.date <= end) total += transaction.amount
  }
  return total
}

export function spentByCategory(
  transactions: Transaction[],
  start: string,
  end: string,
): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue
    if (transaction.date < start || transaction.date > end) continue
    const category = transaction.category ?? 'lain'
    totals[category] = (totals[category] ?? 0) + transaction.amount
  }
  return totals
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

export function budgetLeft(
  budgets: Budget[],
  transactions: Transaction[],
  month: string,
  start: string,
  end: string,
): number {
  return monthlyBudgetTotal(budgets, month) - spentInRange(transactions, start, end)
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
