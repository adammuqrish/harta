import { describe, expect, it } from 'vitest'
import type { Account, Balance } from '../data/types'
import { EMPTY_DATA } from '../data/types'
import { networthAt } from './networth'
import { scopeAccounts, scopeValue } from './chart-series'

function account(id: string, name: string, category: Account['category'], bucket?: Account['bucket']): Account {
  return { id, name, category, liquid: false, zakat: false, bucket, archivedAt: null }
}

const inv1 = account('inv1', 'ASB', 'fund', 'investment')
const inv2 = account('inv2', 'ASM', 'fund', 'investment')
const sav = account('sav', 'Tabung', 'fund', 'saving')
const spend = account('spend', 'Dompet', 'cash', 'spending')
const cash1 = account('cash1', 'BIMB', 'cash')
const cash2 = account('cash2', 'CIMB', 'cash')
const kwsp = account('kwsp', 'KWSP Syariah', 'retirement')
const debt = account('debt', 'JPA', 'debt')

const balances: Balance[] = [
  { accountId: 'inv1', month: '2026-10', amount: 1000 },
  { accountId: 'inv2', month: '2026-10', amount: 2000 },
  { accountId: 'sav', month: '2026-10', amount: 300 },
  { accountId: 'spend', month: '2026-10', amount: 40 },
  { accountId: 'cash1', month: '2026-10', amount: 500 },
  { accountId: 'cash2', month: '2026-10', amount: 700 },
  { accountId: 'kwsp', month: '2026-10', amount: 8000 },
  { accountId: 'debt', month: '2026-10', amount: 1500 },
  { accountId: 'inv1', month: '2026-11', amount: 1100 },
]

const data = { ...EMPTY_DATA, accounts: [inv1, inv2, sav, spend, cash1, cash2, kwsp, debt], balances }

describe('scopeValue', () => {
  it('sums the investment bucket and carries balances forward', () => {
    expect(scopeValue(data, '2026-10', 'investment')).toBe(3000)
    expect(scopeValue(data, '2026-11', 'investment')).toBe(3100)
  })

  it('sums the saving bucket', () => {
    expect(scopeValue(data, '2026-10', 'saving')).toBe(300)
  })

  it('sums the spending bucket even when the account is cash', () => {
    expect(scopeValue(data, '2026-10', 'spending')).toBe(40)
  })

  it('sums cash accounts with no bucket only', () => {
    expect(scopeValue(data, '2026-10', 'cash')).toBe(1200)
  })

  it('sums retirement accounts by category', () => {
    expect(scopeValue(data, '2026-10', 'retirement')).toBe(8000)
  })

  it('reads one account by id', () => {
    expect(scopeValue(data, '2026-11', 'inv2')).toBe(2000)
    expect(scopeValue(data, '2026-10', 'debt')).toBe(1500)
  })

  it('uses the same value as networthAt for net', () => {
    expect(scopeValue(data, '2026-10', 'net')).toBe(networthAt(data, '2026-10'))
    expect(scopeValue(data, '2026-11', 'net')).toBe(networthAt(data, '2026-11'))
  })
})

describe('scopeAccounts', () => {
  it('includes debt as a negative value that sums to the net total', () => {
    const rows = scopeAccounts(data, '2026-10', 'net')

    expect(rows.find((row) => row.name === 'JPA')?.value).toBe(-1500)
    expect(rows.reduce((sum, row) => sum + row.value, 0)).toBe(scopeValue(data, '2026-10', 'net'))
  })

  it('drops accounts with a zero value', () => {
    const zeroed = {
      ...data,
      balances: data.balances.map((b) => (b.accountId === 'cash2' ? { ...b, amount: 0 } : b)),
    }

    expect(scopeAccounts(zeroed, '2026-10', 'net').some((row) => row.name === 'CIMB')).toBe(false)
  })

  it('sorts by value descending', () => {
    expect(scopeAccounts(data, '2026-10', 'net').map((row) => row.name)).toEqual([
      'KWSP Syariah', 'ASM', 'ASB', 'CIMB', 'BIMB', 'Tabung', 'Dompet', 'JPA',
    ])
  })
})
