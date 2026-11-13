import type { Bill, BillPayment, Budget, Expense, Income } from '../data/types'
import { RELIEFS } from '../data/labels'

export function incomeInMonth(incomes: Income[], month: string): number {
  let total = 0
  for (const income of incomes) {
    if (income.date.startsWith(month)) total += income.amount
  }
  return total
}

// The share of income kept. Null means there is no income to compare against.
export function savingsRate(income: number, spent: number): number | null {
  return income > 0 ? (income - spent) / income : null
}

export function spentInMonth(expenses: Expense[], month: string): number {
  let total = 0
  for (const expense of expenses) {
    if (expense.date.startsWith(month)) total += expense.amount
  }
  return total
}

export function spentByCategory(expenses: Expense[], month: string): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const expense of expenses) {
    if (!expense.date.startsWith(month)) continue
    totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount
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

export function budgetLeft(budgets: Budget[], expenses: Expense[], month: string): number {
  return monthlyBudgetTotal(budgets, month) - spentInMonth(expenses, month)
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

export function reliefTotals(expenses: Expense[], year: string): ReliefTotal[] {
  const spent: Record<string, number> = {}
  for (const expense of expenses) {
    if (expense.relief === null || !expense.date.startsWith(year)) continue
    spent[expense.relief] = (spent[expense.relief] ?? 0) + expense.amount
  }
  return RELIEFS.map((relief) => ({
    id: relief.id,
    name: relief.name,
    spent: Math.min(spent[relief.id] ?? 0, relief.cap),
    cap: relief.cap,
  }))
}
