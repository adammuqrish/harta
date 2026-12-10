import dayjs from 'dayjs'
import type { HartaData } from '../data/types'
import { accountValue, monthOverMonth, networthAt } from './networth'
import { monthOf } from './months'
import { carriedBudgets, incomeInMonth, spentInMonth } from './budget'

export interface DashboardKpis {
  netWorth: number
  netChange: number | null
  income: number
  spent: number
  investmentValue: number
  safeToSpend: number | null
  hasBudget: boolean
}

export function dashboardKpis(data: HartaData, month: string): DashboardKpis {
  const investmentAccounts = data.accounts.filter(
    (a) =>
      a.category !== 'debt' &&
      (a.bucket === 'investment' ||
        ((a.performance ?? false) && (a.category === 'retirement' || a.category === 'fund'))),
  )
  const investmentValue = investmentAccounts.reduce(
    (sum, a) => sum + accountValue(data, a, month),
    0,
  )

  const budgets = carriedBudgets(data.budgets, month)
  const hasBudget = budgets.reduce((sum, b) => sum + b.amount, 0) > 0
  const spentThisMonth = spentInMonth(data.transactions, month)
  const left = budgets.reduce((sum, b) => sum + b.amount, 0) - spentThisMonth
  const daysInMonth = dayjs(`${month}-01`).daysInMonth()
  const daysLeft =
    month === monthOf(new Date()) ? daysInMonth - dayjs().date() + 1 : daysInMonth
  const safeToSpend = hasBudget ? Math.max(0, left) / daysLeft : null

  return {
    netWorth: networthAt(data, month),
    netChange: monthOverMonth(data, month),
    income: incomeInMonth(data.transactions, month),
    spent: spentInMonth(data.transactions, month),
    investmentValue,
    safeToSpend,
    hasBudget,
  }
}
