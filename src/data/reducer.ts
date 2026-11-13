import type { Account, Bill, Expense, Goal, HartaData, Income, Settings } from './types'

export type Action =
  | { type: 'setBalance'; accountId: string; month: string; amount: number }
  | { type: 'addAccount'; account: Account }
  | { type: 'updateAccount'; account: Account }
  | { type: 'archiveAccount'; id: string; month: string }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'addGoal'; goal: Goal }
  | { type: 'removeGoal'; id: string }
  | { type: 'addExpense'; expense: Expense }
  | { type: 'removeExpense'; id: string }
  | { type: 'addIncome'; income: Income }
  | { type: 'removeIncome'; id: string }
  | { type: 'setBudget'; month: string; category: string; amount: number }
  | { type: 'addBill'; bill: Bill }
  | { type: 'removeBill'; id: string }
  | { type: 'toggleBillPaid'; billId: string; month: string }
  | { type: 'replaceAll'; data: HartaData }

export function reduceHarta(data: HartaData, action: Action): HartaData {
  switch (action.type) {
    case 'setBalance': {
      const balances = data.balances.filter(
        (b) => !(b.accountId === action.accountId && b.month === action.month),
      )
      return {
        ...data,
        balances: [
          ...balances,
          { accountId: action.accountId, month: action.month, amount: action.amount },
        ],
      }
    }
    case 'addAccount':
      return { ...data, accounts: [...data.accounts, action.account] }
    case 'updateAccount':
      return {
        ...data,
        accounts: data.accounts.map((a) => (a.id === action.account.id ? action.account : a)),
      }
    case 'archiveAccount':
      return {
        ...data,
        accounts: data.accounts.map((a) =>
          a.id === action.id ? { ...a, archivedAt: action.month } : a,
        ),
      }
    case 'updateSettings':
      return { ...data, settings: { ...data.settings, ...action.patch } }
    case 'addGoal':
      return { ...data, goals: [...data.goals, action.goal] }
    case 'removeGoal':
      return { ...data, goals: data.goals.filter((g) => g.id !== action.id) }
    case 'addExpense':
      return { ...data, expenses: [...data.expenses, action.expense] }
    case 'removeExpense':
      return { ...data, expenses: data.expenses.filter((e) => e.id !== action.id) }
    case 'addIncome':
      return { ...data, incomes: [...data.incomes, action.income] }
    case 'removeIncome':
      return { ...data, incomes: data.incomes.filter((i) => i.id !== action.id) }
    case 'setBudget': {
      const budgets = data.budgets.filter(
        (b) => !(b.month === action.month && b.category === action.category),
      )
      return {
        ...data,
        budgets: [...budgets, { month: action.month, category: action.category, amount: action.amount }],
      }
    }
    case 'addBill':
      return { ...data, bills: [...data.bills, action.bill] }
    case 'removeBill':
      return {
        ...data,
        bills: data.bills.filter((b) => b.id !== action.id),
        billPayments: data.billPayments.filter((p) => p.billId !== action.id),
      }
    case 'toggleBillPaid': {
      const exists = data.billPayments.some(
        (p) => p.billId === action.billId && p.month === action.month,
      )
      return {
        ...data,
        billPayments: exists
          ? data.billPayments.filter(
              (p) => !(p.billId === action.billId && p.month === action.month),
            )
          : [...data.billPayments, { billId: action.billId, month: action.month }],
      }
    }
    case 'replaceAll':
      return action.data
  }
}
