import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from './data/types'
import { reduceHarta } from './data/reducer'
import { dashboardKpis } from './lib/dashboard-kpis'

const account = {
  id: 'a',
  name: 'ASB',
  category: 'fund' as const,
  liquid: false,
  zakat: true,
  performance: true,
  bucket: 'investment' as const,
  archivedAt: null,
}

describe('review fixes', () => {
  it('keeps a contribution when Quick Record replaces a balance', () => {
    const start = {
      ...EMPTY_DATA,
      accounts: [account],
      balances: [{ accountId: 'a', month: '2026-11', amount: 1120, contribution: 100 }],
    }
    const existing = start.balances.find((b) => b.accountId === 'a' && b.month === '2026-11')
    const out = reduceHarta(start, {
      type: 'setBalance',
      accountId: 'a',
      month: '2026-11',
      amount: 1150,
      contribution: existing?.contribution,
    })
    expect(out.balances[0]).toEqual({ accountId: 'a', month: '2026-11', amount: 1150, contribution: 100 })
  })

  it('does not mix cash gain into investment ROI', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        account,
        { ...account, id: 'cash', name: 'Cash', category: 'cash' as const, bucket: undefined },
      ],
      balances: [
        { accountId: 'a', month: '2026-10', amount: 1000 },
        { accountId: 'a', month: '2026-11', amount: 1100 },
        { accountId: 'cash', month: '2026-10', amount: 500 },
        { accountId: 'cash', month: '2026-11', amount: 600 },
      ],
    }
    expect(dashboardKpis(d, '2026-11').roi).toBeCloseTo(0.1)
  })

  it('uses carried budgets for safe-to-spend', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [account],
      budgets: [{ month: '2026-10', category: 'makan', amount: 300 }],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.hasBudget).toBe(true)
    expect(k.safeToSpend).toBeGreaterThan(0)
  })
})
