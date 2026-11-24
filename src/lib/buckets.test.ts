import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Pot } from '../data/types'
import { allocatePots, bucketAccounts, bucketTotal } from './buckets'

const asb: Account = {
  id: 'a', name: 'ASB', category: 'fund', liquid: false, zakat: true,
  performance: true, bucket: 'saving', archivedAt: null,
}
const versa: Account = {
  id: 'v', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true,
  bucket: 'saving', archivedAt: null,
}
const untagged: Account = {
  id: 'x', name: 'Akaun baru', category: 'cash', liquid: true, zakat: true, archivedAt: null,
}
const pots: Pot[] = [
  { id: 'e', name: 'Kecemasan', target: 1000, order: 0 },
  { id: 'k', name: 'Kahwin', target: 500, order: 1 },
]

describe('buckets', () => {
  it('fills the first pot before the second', () => {
    const out = allocatePots(pots, 1200)
    expect(out.rows.map((r) => r.balance)).toEqual([1000, 200])
    expect(out.extra).toBe(0)
  })

  it('shows the leftover when every pot is full', () => {
    const out = allocatePots(pots, 2000)
    expect(out.rows.map((r) => r.balance)).toEqual([1000, 500])
    expect(out.extra).toBe(500)
    expect(out.rows.reduce((s, r) => s + r.balance, 0) + out.extra).toBe(2000)
  })

  it('skips a zero target without losing money', () => {
    const withZero: Pot[] = [{ id: 'z', name: 'Tiada sasaran', target: 0, order: 0 }, ...pots]
    const out = allocatePots(withZero, 1200)
    expect(out.rows[0].balance).toBe(0)
    expect(out.rows[1].balance).toBe(1000)
    expect(out.extra).toBe(0)
  })

  it('recalculates when the order changes', () => {
    const reordered: Pot[] = [
      { ...pots[1], order: 0 },
      { ...pots[0], order: 1 },
    ]
    expect(allocatePots(reordered, 1200).rows.map((r) => r.balance)).toEqual([500, 700])
  })

  it('rounds away floating dust in the leftover', () => {
    const three: Pot[] = [
      { id: 'x', name: 'X', target: 0.1, order: 0 },
      { id: 'y', name: 'Y', target: 0.1, order: 1 },
      { id: 'z', name: 'Z', target: 0.1, order: 2 },
    ]
    expect(allocatePots(three, 0.1 + 0.2).extra).toBe(0)
  })

  it('only includes accounts tagged with that bucket', () => {
    const data = {
      ...EMPTY_DATA,
      accounts: [asb, versa, untagged],
      balances: [
        { accountId: 'a', month: '2026-11', amount: 1000 },
        { accountId: 'v', month: '2026-11', amount: 200 },
        { accountId: 'x', month: '2026-11', amount: 900 },
      ],
    }
    expect(bucketAccounts(data, 'saving', '2026-11').map((a) => a.id)).toEqual(['a', 'v'])
    expect(bucketTotal(data, 'saving', '2026-11')).toBe(1200)
    expect(bucketTotal(data, 'spending', '2026-11')).toBe(0)
  })
})
