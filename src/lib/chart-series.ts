import type { Account, HartaData } from '../data/types'
import { accountValue, networthAt } from './networth'

// A scope is one of the summary buckets or an account id.
function inScope(scope: string, account: Account): boolean {
  if (scope === 'cash') return account.category === 'cash' && account.bucket === undefined
  if (scope === 'retirement') return account.category === 'retirement'
  if (scope === 'investment' || scope === 'saving' || scope === 'spending') return account.bucket === scope
  return account.id === scope
}

export function scopeValue(data: HartaData, month: string, scope: string): number {
  if (scope === 'net') return networthAt(data, month)

  let total = 0
  for (const account of data.accounts) {
    if (inScope(scope, account)) total += accountValue(data, account, month)
  }
  return total
}

export function scopeAccounts(data: HartaData, month: string, scope: string): { name: string; value: number }[] {
  const rows: { name: string; value: number }[] = []
  for (const account of data.accounts) {
    if (scope !== 'net' && !inScope(scope, account)) continue
    const raw = accountValue(data, account, month)
    const value = scope === 'net' && account.category === 'debt' ? -raw : raw
    if (value === 0) continue
    rows.push({ name: account.name, value })
  }
  return rows.sort((a, b) => b.value - a.value)
}
