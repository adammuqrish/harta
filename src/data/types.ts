export type Category = 'retirement' | 'fund' | 'cash' | 'debt'

export type BucketId = 'spending' | 'saving' | 'investment'

export interface Account {
  id: string
  name: string
  category: Category
  liquid: boolean
  zakat: boolean
  performance?: boolean
  bucket?: BucketId
  archivedAt: string | null
}

export interface Balance {
  accountId: string
  month: string
  amount: number
  contribution?: number
  withdrawal?: number
}

export interface Goal {
  id: string
  name: string
  target: number
  targetDate: string | null
}

export type TransactionKind = 'income' | 'expense' | 'transfer'

export interface Transaction {
  id: string
  date: string
  kind: TransactionKind
  amount: number
  accountId: string | null
  toAccountId: string | null
  category: string | null
  note: string
  relief: string | null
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

export interface Pot {
  id: string
  name: string
  target: number
  order: number
}

export interface GoldPrice {
  date: string
  pricePerGram: number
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
  transactions: Transaction[]
  budgets: Budget[]
  bills: Bill[]
  billPayments: BillPayment[]
  pots: Pot[]
  goldPrices: GoldPrice[]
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
  transactions: [],
  budgets: [],
  bills: [],
  billPayments: [],
  pots: [],
  goldPrices: [],
}
