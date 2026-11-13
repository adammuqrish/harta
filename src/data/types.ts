export type Category = 'retirement' | 'fund' | 'cash' | 'debt'

export interface Account {
  id: string
  name: string
  category: Category
  liquid: boolean
  zakat: boolean
  archivedAt: string | null
}

export interface Balance {
  accountId: string
  month: string
  amount: number
}

export interface Goal {
  id: string
  name: string
  target: number
  targetDate: string
}

export interface Expense {
  id: string
  date: string
  amount: number
  category: string
  note: string
  relief: string | null
}

export interface Income {
  id: string
  date: string
  source: string
  amount: number
}

export interface Budget {
  month: string
  category: string
  amount: number
}

export interface Bill {
  id: string
  name: string
  amount: number
  dueDay: number
}

export interface BillPayment {
  billId: string
  month: string
}

export interface Settings {
  goldPerGram: number | null
  goldFetchedAt: string | null
  monthlySpend: number
  haulStart: string | null
  lastExportAt: string | null
}

export interface HartaData {
  version: 1
  settings: Settings
  accounts: Account[]
  balances: Balance[]
  goals: Goal[]
  expenses: Expense[]
  incomes: Income[]
  budgets: Budget[]
  bills: Bill[]
  billPayments: BillPayment[]
}

export const EMPTY_DATA: HartaData = {
  version: 1,
  settings: {
    goldPerGram: null,
    goldFetchedAt: null,
    monthlySpend: 0,
    haulStart: null,
    lastExportAt: null,
  },
  accounts: [],
  balances: [],
  goals: [],
  expenses: [],
  incomes: [],
  budgets: [],
  bills: [],
  billPayments: [],
}
