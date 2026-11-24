import dayjs from 'dayjs'
import type { HartaData } from '../data/types'
import { accountValue, monthOverMonth, networthAt } from './networth'
import { prevMonth } from './months'
import { incomeInMonth, spentInMonth, budgetLeft, monthlyBudgetTotal } from './budget'
import { performanceForMonth } from './performance'

export interface DashboardKpis {
  netWorth: number
  netChange: number | null
  income: number
  spent: number
  investmentValue: number
  roi: number | null
  safeToSpend: number | null
  hasBudget: boolean
}

export function dashboardKpis(data: HartaData, month: string): DashboardKpis {
  const performance = performanceForMonth(data, month)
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
  const previousBalance = investmentAccounts.reduce(
    (sum, a) => sum + accountValue(data, a, prevMonth(month)),
    0,
  )
  const roi = previousBalance > 0 ? performance.gain / previousBalance : null

  const hasBudget = monthlyBudgetTotal(data.budgets, month) > 0
  const left = budgetLeft(data.budgets, data.transactions, month)
  const daysInMonth = dayjs(`${month}-01`).daysInMonth()
  const safeToSpend = hasBudget ? Math.max(0, left) / daysInMonth : null

  return {
    netWorth: networthAt(data, month),
    netChange: monthOverMonth(data, month),
    income: incomeInMonth(data.transactions, month),
    spent: spentInMonth(data.transactions, month),
    investmentValue,
    roi,
    safeToSpend,
    hasBudget,
  }
}
