import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import { dashboardKpis } from './dashboard-kpis'

describe('dashboardKpis', () => {
  it('uses zero for an empty dataset', () => {
    const k = dashboardKpis(EMPTY_DATA, '2026-11')
    expect(k.netWorth).toBe(0)
    expect(k.income).toBe(0)
    expect(k.spent).toBe(0)
    expect(k.investmentValue).toBe(0)
    expect(k.safeToSpend).toBeNull()
    expect(k.hasBudget).toBe(false)
  })

  it('excludes debt from investment value', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'a', name: 'ASB', category: 'fund' as const, liquid: false, zakat: true, performance: true, bucket: 'saving' as const, archivedAt: null },        { id: 'd', name: 'Loan', category: 'debt' as const, liquid: false, zakat: false, archivedAt: null },
      ],
      balances: [
        { accountId: 'a', month: '2026-11', amount: 1000 },
        { accountId: 'd', month: '2026-11', amount: 9000 },
      ],
    }
    expect(dashboardKpis(d, '2026-11').investmentValue).toBe(1000)
  })

  it('reports no safe-to-spend when there is no budget', () => {
    const k = dashboardKpis(EMPTY_DATA, '2026-11')
    expect(k.safeToSpend).toBeNull()
  })

  it('keeps netWorth and netChange semantics unchanged', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'inv', name: 'Fund', category: 'fund' as const, liquid: false, zakat: false, bucket: 'investment' as const, archivedAt: null },
      ],
      balances: [
        { accountId: 'inv', month: '2026-10', amount: 1000 },
        { accountId: 'inv', month: '2026-11', amount: 1150, contribution: 100, withdrawal: 25 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.netWorth).toBe(1150)
    expect(k.netChange).toBe(150)
  })
})
