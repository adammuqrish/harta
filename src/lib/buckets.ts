import type { Account, BucketId, HartaData, Pot } from '../data/types'
import { accountValue } from './networth'

export const BUCKETS: { id: BucketId; label: string }[] = [
  { id: 'spending', label: 'Perbelanjaan' },
  { id: 'saving', label: 'Simpanan' },
  { id: 'investment', label: 'Pelaburan' },
]

export function bucketAccounts(data: HartaData, bucket: BucketId, month: string): Account[] {
  return data.accounts.filter(
    (a) =>
      a.bucket === bucket &&
      (a.archivedAt === null || month < a.archivedAt),
  )
}

export function bucketTotal(data: HartaData, bucket: BucketId, month: string): number {
  return bucketAccounts(data, bucket, month).reduce(
    (sum, account) => sum + accountValue(data, account, month),
    0,
  )
}

export interface PotBalance {
  pot: Pot
  balance: number
  remaining: number
}

export interface PotResult {
  rows: PotBalance[]
  extra: number
  total: number
}

export function allocatePots(pots: Pot[], total: number): PotResult {
  let left = Math.max(0, total)
  const rows: PotBalance[] = []
  for (const pot of [...pots].sort((a, b) => a.order - b.order)) {
    let balance = 0
    if (pot.target > 0) {
      balance = Math.min(left, pot.target)
      left -= balance
    }
    rows.push({ pot, balance, remaining: Math.max(0, pot.target - balance) })
  }
  return { rows, extra: Number(left.toFixed(2)), total }
}
