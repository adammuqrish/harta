import type { Account, HartaData } from '../data/types'
import { accountValue, networthAt } from './networth'

// A scope is one of the summary buckets or an account id.
export function scopeValue(data: HartaData, month: string, scope: string): number {
  if (scope === 'net') return networthAt(data, month)

  const inScope = (account: Account): boolean => {
    if (scope === 'cash') return account.category === 'cash' && account.bucket === undefined
    if (scope === 'retirement') return account.category === 'retirement'
    if (scope === 'investment' || scope === 'saving' || scope === 'spending') return account.bucket === scope
    return account.id === scope
  }

  let total = 0
  for (const account of data.accounts) {
    if (inScope(account)) total += accountValue(data, account, month)
  }
  return total
}
