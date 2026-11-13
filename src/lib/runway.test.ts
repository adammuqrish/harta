import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account } from '../data/types'
import { fireNumber, liquidTotal, runwayMonths } from './runway'

const cash: Account = { id: 'a1', name: 'Versa', category: 'cash', liquid: true, zakat: true, archivedAt: null }
const kwsp: Account = { id: 'a2', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const spend: Account = { id: 'a3', name: 'Simpanan Tetap', category: 'cash', liquid: false, zakat: true, archivedAt: null }

describe('runway', () => {
  it('adds only liquid accounts', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [cash, kwsp, spend],
      balances: [
        { accountId: 'a1', month: '2026-11', amount: 10000 },
        { accountId: 'a2', month: '2026-11', amount: 50000 },
        { accountId: 'a3', month: '2026-11', amount: 7000 },
      ],
    }
    expect(liquidTotal(d, '2026-11')).toBe(10000)
  })

  it('divides savings by monthly spend', () => {
    expect(runwayMonths(10000, 2500)).toBe(4)
  })

  it('returns null when spend is zero', () => {
    expect(runwayMonths(10000, 0)).toBeNull()
  })

  it('fire number is 25 times a year of spending', () => {
    expect(fireNumber(2500)).toBe(750000)
  })
})
