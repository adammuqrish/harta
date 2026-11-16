import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Balance } from '../data/types'
import {
  accountValue,
  firstMonth,
  latestMonth,
  monthOverMonth,
  networthAt,
} from './networth'

const kwsp: Account = { id: 'a1', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const asb: Account = { id: 'a2', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null }
const car: Account = { id: 'a3', name: 'Kereta', category: 'debt', liquid: false, zakat: false, archivedAt: null }

function data(
  accounts: Account[] = [kwsp, asb, car],
  balances: Balance[] = [
    { accountId: 'a1', month: '2026-10', amount: 80000 },
    { accountId: 'a2', month: '2026-10', amount: 40000 },
    { accountId: 'a3', month: '2026-10', amount: 45000 },
  ],
) {
  return { ...EMPTY_DATA, accounts, balances }
}

describe('networth', () => {
  it('subtracts debt accounts', () => {
    expect(networthAt(data(), '2026-10')).toBe(75000)
  })

  it('carries the last known balance forward into a month with no rows', () => {
    expect(networthAt(data(), '2026-11')).toBe(75000)
  })

  it('returns 0 for a month before any balance exists', () => {
    expect(networthAt(data(), '2026-09')).toBe(0)
  })

  it('a zero balance is real money, not missing data', () => {
    const d = data([kwsp], [
      { accountId: 'a1', month: '2026-10', amount: 80000 },
      { accountId: 'a1', month: '2026-11', amount: 0 },
    ])
    expect(accountValue(d, kwsp, '2026-11')).toBe(0)
    expect(networthAt(d, '2026-12')).toBe(0)
  })

  it('an archived account still counts for months before the archive month', () => {
    const closed: Account = { ...asb, archivedAt: '2026-11' }
    const d = data([kwsp, closed], [
      { accountId: 'a1', month: '2026-10', amount: 80000 },
      { accountId: 'a2', month: '2026-10', amount: 40000 },
    ])
    expect(networthAt(d, '2026-10')).toBe(120000)
    expect(networthAt(d, '2026-11')).toBe(80000)
  })

  it('monthOverMonth is null when the previous month has no history', () => {
    expect(monthOverMonth(data(), '2026-10')).toBeNull()
  })

  it('monthOverMonth compares against the previous month', () => {
    const d = data([kwsp], [
      { accountId: 'a1', month: '2026-10', amount: 1000 },
      { accountId: 'a1', month: '2026-11', amount: 1500 },
    ])
    expect(monthOverMonth(d, '2026-11')).toBe(500)
  })

  it('latestMonth is the newest month with any balance', () => {
    expect(latestMonth(data())).toBe('2026-10')
    expect(latestMonth(EMPTY_DATA)).toBeNull()
  })

  it('firstMonth is the oldest month with any balance', () => {
    const d = data([kwsp], [
      { accountId: 'a1', month: '2026-11', amount: 1000 },
      { accountId: 'a1', month: '2026-09', amount: 800 },
    ])
    expect(firstMonth(d)).toBe('2026-09')
    expect(firstMonth(EMPTY_DATA)).toBeNull()
  })

  it('transactions never move a typed balance', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [kwsp],
      balances: [{ accountId: 'a1', month: '2026-10', amount: 80000 }],
      transactions: [
        {
          id: 't1',
          date: '2026-10-05',
          kind: 'income' as const,
          amount: 5000,
          accountId: 'a1',
          toAccountId: null,
          category: null,
          note: '',
          relief: null,
        },
      ],
    }
    expect(accountValue(d, kwsp, '2026-10')).toBe(80000)
    expect(networthAt(d, '2026-11')).toBe(80000)
  })
})
