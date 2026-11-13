import type { Category } from './types'

export const CATEGORY_LABEL: Record<Category, string> = {
  retirement: 'Persaraan',
  fund: 'Amanah Saham',
  cash: 'Tunai',
  debt: 'Hutang',
}

export const CATEGORIES: Category[] = ['retirement', 'fund', 'cash', 'debt']
