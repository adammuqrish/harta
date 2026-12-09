import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account } from '../data/types'
import { haulStatus, nisab, zakatBase, zakatDue } from './zakat'

const kwsp: Account = { id: 'a1', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const asb: Account = { id: 'a2', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null }
const ptptn: Account = { id: 'a3', name: 'PTPTN', category: 'debt', liquid: false, zakat: true, archivedAt: null }
const car: Account = { id: 'a4', name: 'Kereta', category: 'debt', liquid: false, zakat: false, archivedAt: null }

function data(accounts: Account[], balances: { accountId: string; month: string; amount: number }[]) {
  return { ...EMPTY_DATA, accounts, balances }
}

describe('zakat', () => {
  it('nisab is 85 grams of gold', () => {
    expect(nisab(513)).toBe(43605)
  })

  it('base adds zakat accounts and subtracts zakat debts only', () => {
    const d = data([kwsp, asb, ptptn, car], [
      { accountId: 'a1', month: '2026-11', amount: 30000 },
      { accountId: 'a2', month: '2026-11', amount: 20000 },
      { accountId: 'a3', month: '2026-11', amount: 5000 },
      { accountId: 'a4', month: '2026-11', amount: 40000 },
    ])
    expect(zakatBase(d, '2026-11')).toBe(45000)
  })

  it('pays nothing below nisab', () => {
    expect(zakatDue(40000, 43605)).toBe(0)
  })

  it('pays 2.5% at or above nisab', () => {
    expect(zakatDue(50000, 43605)).toBe(1250)
    expect(zakatDue(43605, 43605)).toBe(1090.125)
  })

  it('counts days since the haul started', () => {
    const d = data([kwsp], [{ accountId: 'a1', month: '2026-11', amount: 90000 }])
    const result = haulStatus(d, '2026-10-01', 43605, new Date('2026-11-13T00:00:00Z'))
    expect(result.days).toBe(43)
    expect(result.eligible).toBe(false)
  })

  it('is eligible after a year when every month clears nisab', () => {
    const d = data([kwsp], [
      { accountId: 'a1', month: '2025-11', amount: 90000 },
      { accountId: 'a1', month: '2026-11', amount: 95000 },
    ])
    const result = haulStatus(d, '2025-11-01', 43605, new Date('2026-11-13T00:00:00Z'))
    expect(result.eligible).toBe(true)
    expect(result.failingMonths).toEqual([])
  })

  it('checks the zakatable base, not the whole net worth', () => {
    const nonZakat: Account = { id: 'a5', name: 'Simpanan', category: 'cash', liquid: true, zakat: false, archivedAt: null }
    const d = data([kwsp, nonZakat], [
      { accountId: 'a1', month: '2026-10', amount: 1000 },
      { accountId: 'a5', month: '2026-10', amount: 50000 },
    ])
    const result = haulStatus(d, '2026-10-01', 43605, new Date('2026-11-13T00:00:00Z'))
    expect(result.failingMonths).toEqual(['2026-10'])
    expect(result.eligible).toBe(false)
  })

  it('names the months that fell below nisab', () => {
    const d = data([kwsp], [
      { accountId: 'a1', month: '2026-10', amount: 90000 },
      { accountId: 'a1', month: '2026-11', amount: 1000 },
    ])
    const result = haulStatus(d, '2025-11-01', 43605, new Date('2026-11-13T00:00:00Z'))
    expect(result.eligible).toBe(false)
    expect(result.failingMonths).toContain('2026-11')
  })
})
