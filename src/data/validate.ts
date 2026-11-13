import type { Account, Balance, Category, HartaData } from './types'

const CATEGORIES: Category[] = ['retirement', 'fund', 'cash', 'debt']

function isAccount(value: unknown): value is Account {
  if (typeof value !== 'object' || value === null) return false
  const a = value as Record<string, unknown>
  return (
    typeof a.id === 'string' &&
    typeof a.name === 'string' &&
    CATEGORIES.includes(a.category as Category) &&
    typeof a.liquid === 'boolean' &&
    typeof a.zakat === 'boolean' &&
    (a.archivedAt === null || typeof a.archivedAt === 'string')
  )
}

function isBalance(value: unknown): value is Balance {
  if (typeof value !== 'object' || value === null) return false
  const b = value as Record<string, unknown>
  return (
    typeof b.accountId === 'string' &&
    typeof b.month === 'string' &&
    /^\d{4}-\d{2}$/.test(b.month) &&
    typeof b.amount === 'number' &&
    Number.isFinite(b.amount)
  )
}

export function looksLikeData(value: unknown): value is HartaData {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (v.version !== 1) return false
  if (!Array.isArray(v.accounts) || !v.accounts.every(isAccount)) return false
  if (!Array.isArray(v.balances) || !v.balances.every(isBalance)) return false
  if (!Array.isArray(v.goals)) return false
  if (typeof v.settings !== 'object' || v.settings === null) return false
  const ids = new Set((v.accounts as Account[]).map((a) => a.id))
  return (v.balances as Balance[]).every((b) => ids.has(b.accountId))
}
