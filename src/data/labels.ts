import type { Category, TransactionKind } from './types'

export const KIND_LABEL: Record<TransactionKind, string> = {
  income: 'Masuk',
  expense: 'Keluar',
  transfer: 'Pindah',
}

export const CATEGORY_LABEL: Record<Category, string> = {
  retirement: 'Persaraan',
  fund: 'Amanah Saham',
  cash: 'Tunai',
  debt: 'Hutang',
}

export const CATEGORIES: Category[] = ['retirement', 'fund', 'cash', 'debt']

export interface ExpenseCategory {
  id: string
  name: string
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { id: 'makan', name: 'Makan' },
  { id: 'transport', name: 'Pengangkutan' },
  { id: 'bil', name: 'Bil & Utiliti' },
  { id: 'rumah', name: 'Rumah' },
  { id: 'kesihatan', name: 'Kesihatan' },
  { id: 'pendidikan', name: 'Pendidikan' },
  { id: 'gaya', name: 'Gaya Hidup' },
  { id: 'lain', name: 'Lain-lain' },
]

export interface Relief {
  id: string
  name: string
  cap: number
}

// Caps follow the usual LHDN relief list. They are a guide, not tax advice.
export const RELIEFS: Relief[] = [
  { id: 'epf', name: 'KWSP (EPF)', cap: 4000 },
  { id: 'life', name: 'Insurans nyawa', cap: 3000 },
  { id: 'lifestyle', name: 'Gaya hidup', cap: 2500 },
  { id: 'medical', name: 'Perubatan', cap: 10000 },
  { id: 'education', name: 'Pendidikan', cap: 7000 },
  { id: 'sspn', name: 'SSPN', cap: 8000 },
  { id: 'prs', name: 'PRS', cap: 3000 },
]
