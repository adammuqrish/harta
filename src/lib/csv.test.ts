import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import { balancesCsv } from './csv'

describe('balancesCsv', () => {
  it('writes a header and one row per balance', () => {
    const data = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'a1', name: 'ASB', category: 'fund' as const, liquid: false, zakat: true, archivedAt: null },
        { id: 'a2', name: 'Kereta', category: 'debt' as const, liquid: false, zakat: false, archivedAt: null },
      ],
      balances: [
        { accountId: 'a1', month: '2026-11', amount: 1753.29 },
        { accountId: 'a2', month: '2026-11', amount: 7493.9 },
        { accountId: 'a1', month: '2026-10', amount: 1700 },
      ],
    }
    const lines = balancesCsv(data).trim().split('\n')
    expect(lines[0]).toBe('bulan,akaun,kategori,jumlah')
    expect(lines).toHaveLength(4)
    expect(lines[1]).toBe('2026-10,ASB,Amanah Saham,1700.00')
    expect(lines[3]).toBe('2026-11,Kereta,Hutang,-7493.90')
  })

  it('quotes a name that contains a comma', () => {
    const data = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'a1', name: 'Bank, Maybank', category: 'cash' as const, liquid: true, zakat: true, archivedAt: null },
      ],
      balances: [{ accountId: 'a1', month: '2026-11', amount: 8 }],
    }
    expect(balancesCsv(data).split('\n')[1]).toBe('2026-11,"Bank, Maybank",Tunai,8.00')
  })
})
