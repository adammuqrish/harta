import type { Account, Bill, Goal, HartaData, Pot, Settings, Transaction } from './types'
import { billTransaction, billTransactionId } from '../lib/bills'

export type Action =
  | { type: 'setBalance'; accountId: string; month: string; amount: number; contribution?: number; withdrawal?: number }
  | { type: 'addAccount'; account: Account }
  | { type: 'updateAccount'; account: Account; clearBucket?: boolean }
  | { type: 'archiveAccount'; id: string; month: string }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'addGoal'; goal: Goal }
  | { type: 'removeGoal'; id: string }
  | { type: 'addTransaction'; transaction: Transaction }
  | { type: 'updateTransaction'; transaction: Transaction }
  | { type: 'removeTransaction'; id: string }
  | { type: 'setBudget'; month: string; category: string; amount: number }
  | { type: 'clearBudget'; month: string; category: string }
  | { type: 'addBill'; bill: Bill }
  | { type: 'removeBill'; id: string }
  | { type: 'toggleBillPaid'; billId: string; month: string }
  | { type: 'addPot'; pot: Pot }
  | { type: 'removePot'; id: string }
  | { type: 'setPotTarget'; id: string; target: number }
  | { type: 'movePot'; id: string; direction: -1 | 1 }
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
          {
            accountId: action.accountId,
            month: action.month,
            amount: action.amount,
            ...(action.contribution !== undefined ? { contribution: action.contribution } : {}),
             ...(action.withdrawal !== undefined ? { withdrawal: action.withdrawal } : {}),
          },
        ],
      }
    }
    case 'addAccount':
      return { ...data, accounts: [...data.accounts, action.account] }
    case 'updateAccount':
      return {
        ...data,
        accounts: data.accounts.map((a) => {
          if (a.id !== action.account.id) return a
          if (action.clearBucket !== true) return action.account
          const { bucket: _bucket, ...withoutBucket } = action.account
          return withoutBucket
        }),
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
    case 'addTransaction':
      return { ...data, transactions: [...data.transactions, action.transaction] }
    case 'updateTransaction':
      return {
        ...data,
        transactions: data.transactions.map((t) =>
          t.id === action.transaction.id ? action.transaction : t,
        ),
      }
    case 'removeTransaction':
      return { ...data, transactions: data.transactions.filter((t) => t.id !== action.id) }
    case 'setBudget': {
      const budgets = data.budgets.filter(
        (b) => !(b.month === action.month && b.category === action.category),
      )
      return {
        ...data,
        budgets: [...budgets, { month: action.month, category: action.category, amount: action.amount }],
      }
    }
    case 'clearBudget':
      return {
        ...data,
        budgets: data.budgets.filter(
          (b) => !(b.month === action.month && b.category === action.category),
        ),
      }
    case 'addBill':
      return { ...data, bills: [...data.bills, action.bill] }
    case 'removeBill':
      return {
        ...data,
        bills: data.bills.filter((b) => b.id !== action.id),
        billPayments: data.billPayments.filter((p) => p.billId !== action.id),
        transactions: data.transactions.filter((t) => !t.id.startsWith(`bill-${action.id}-`)),
      }
    case 'toggleBillPaid': {
      const exists = data.billPayments.some(
        (p) => p.billId === action.billId && p.month === action.month,
      )
      const id = billTransactionId(action.billId, action.month)
      if (exists) {
        return {
          ...data,
          billPayments: data.billPayments.filter(
            (p) => !(p.billId === action.billId && p.month === action.month),
          ),
          transactions: data.transactions.filter((t) => t.id !== id),
        }
      }
      const bill = data.bills.find((b) => b.id === action.billId)
      return {
        ...data,
        billPayments: [...data.billPayments, { billId: action.billId, month: action.month }],
        transactions:
          bill === undefined ? data.transactions : [...data.transactions, billTransaction(bill, action.month)],
      }
    }
    case 'addPot':
      return { ...data, pots: [...data.pots, action.pot] }
    case 'removePot':
      return { ...data, pots: data.pots.filter((p) => p.id !== action.id) }
    case 'setPotTarget':
      return {
        ...data,
        pots: data.pots.map((p) => (p.id === action.id ? { ...p, target: action.target } : p)),
      }
    case 'movePot': {
      const ordered = [...data.pots].sort((a, b) => a.order - b.order)
      const index = ordered.findIndex((p) => p.id === action.id)
      const other = index + action.direction
      if (index === -1 || other < 0 || other >= ordered.length) return data
      ;[ordered[index], ordered[other]] = [ordered[other], ordered[index]]
      return {
        ...data,
        pots: ordered.map((pot, i) => ({ ...pot, order: i })),
      }
    }
    case 'replaceAll':
      return action.data
  }
}
