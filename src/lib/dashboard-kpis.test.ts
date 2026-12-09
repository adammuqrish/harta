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
    expect(k.investmentGain).toBe(0)
    expect(k.investmentContributions).toBe(0)
    expect(k.investmentWithdrawals).toBe(0)
    expect(k.roi).toBeNull()
    expect(k.safeToSpend).toBeNull()
    expect(k.hasBudget).toBe(false)
  })

  it('computes roi from gain over previous balance', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'a',
          name: 'ASB',
          category: 'fund' as const,
          liquid: false,
          zakat: true,
          performance: true,
          archivedAt: null,
        },
      ],
      balances: [
        { accountId: 'a', month: '2026-10', amount: 1000 },
        { accountId: 'a', month: '2026-11', amount: 1120, contribution: 100 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.investmentValue).toBe(1120)
    expect(k.roi).toBeCloseTo(0.02)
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

  it('computes investment gain as raw balance change minus contribution plus withdrawal', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'inv',
          name: 'Fund',
          category: 'fund' as const,
          liquid: false,
          zakat: false,
          bucket: 'investment' as const,
          performance: false,
          archivedAt: null,
        },
      ],
      balances: [
        { accountId: 'inv', month: '2026-10', amount: 1000 },
        { accountId: 'inv', month: '2026-11', amount: 1150, contribution: 100, withdrawal: 25 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.investmentContributions).toBe(100)
    expect(k.investmentWithdrawals).toBe(25)
    expect(k.investmentGain).toBe(75)
  })

  it('treats missing contribution and withdrawal as zero', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'inv',
          name: 'Fund',
          category: 'fund' as const,
          liquid: false,
          zakat: false,
          bucket: 'investment' as const,
          archivedAt: null,
        },
      ],
      balances: [
        { accountId: 'inv', month: '2026-10', amount: 1000 },
        { accountId: 'inv', month: '2026-11', amount: 1100 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.investmentContributions).toBe(0)
    expect(k.investmentWithdrawals).toBe(0)
    expect(k.investmentGain).toBe(100)
  })

  it('does not create gain from contribution-only or withdrawal-only months', () => {
    const account = {
      id: 'inv',
      name: 'Fund',
      category: 'fund' as const,
      liquid: false,
      zakat: false,
      bucket: 'investment' as const,
      archivedAt: null,
    }
    const contributionOnly = dashboardKpis(
      {
        ...EMPTY_DATA,
        accounts: [account],
        balances: [
          { accountId: 'inv', month: '2026-10', amount: 1000 },
          { accountId: 'inv', month: '2026-11', amount: 1100, contribution: 100 },
        ],
      },
      '2026-11',
    )
    const withdrawalOnly = dashboardKpis(
      {
        ...EMPTY_DATA,
        accounts: [account],
        balances: [
          { accountId: 'inv', month: '2026-10', amount: 1000 },
          { accountId: 'inv', month: '2026-11', amount: 975, withdrawal: 25 },
        ],
      },
      '2026-11',
    )
    expect(contributionOnly.investmentGain).toBe(0)
    expect(withdrawalOnly.investmentGain).toBe(0)
  })

  it('keeps negative investment gain negative', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'inv',
          name: 'Fund',
          category: 'fund' as const,
          liquid: false,
          zakat: false,
          bucket: 'investment' as const,
          archivedAt: null,
        },
      ],
      balances: [
        { accountId: 'inv', month: '2026-10', amount: 1000 },
        { accountId: 'inv', month: '2026-11', amount: 900 },
      ],
    }
    expect(dashboardKpis(d, '2026-11').investmentGain).toBe(-100)
  })

  it('ignores hutang ordinary cash performance-only and unknown accounts', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'inv', name: 'Fund', category: 'fund' as const, liquid: false, zakat: false, bucket: 'investment' as const, archivedAt: null },
        { id: 'debt', name: 'Loan', category: 'debt' as const, liquid: false, zakat: false, bucket: 'investment' as const, archivedAt: null },
        { id: 'cash', name: 'Cash', category: 'cash' as const, liquid: true, zakat: false, bucket: 'spending' as const, archivedAt: null },
        { id: 'perf', name: 'Performance only', category: 'fund' as const, liquid: false, zakat: false, bucket: 'saving' as const, performance: true, archivedAt: null },
      ],
      balances: [
        { accountId: 'inv', month: '2026-10', amount: 1000 },
        { accountId: 'inv', month: '2026-11', amount: 1100, contribution: 100 },
        { accountId: 'debt', month: '2026-10', amount: 0 },
        { accountId: 'debt', month: '2026-11', amount: 500, contribution: 500 },
        { accountId: 'cash', month: '2026-10', amount: 1000 },
        { accountId: 'cash', month: '2026-11', amount: 2000, contribution: 500 },
        { accountId: 'perf', month: '2026-10', amount: 1000 },
        { accountId: 'perf', month: '2026-11', amount: 2000, contribution: 1000 },
        { accountId: 'unknown', month: '2026-11', amount: 500, contribution: 500 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.investmentGain).toBe(0)
    expect(k.investmentContributions).toBe(100)
    expect(k.investmentWithdrawals).toBe(0)
  })

  it('uses accountValue carry forward and current-month-only contribution rows', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'inv', name: 'Fund', category: 'fund' as const, liquid: false, zakat: false, bucket: 'investment' as const, archivedAt: null },
        { id: 'carry', name: 'Carry forward', category: 'fund' as const, liquid: false, zakat: false, bucket: 'investment' as const, archivedAt: null },
      ],
      balances: [
        { accountId: 'inv', month: '2026-09', amount: 1000, contribution: 500 },
        { accountId: 'inv', month: '2026-10', amount: 1200, contribution: 200, withdrawal: 100 },
        { accountId: 'carry', month: '2026-09', amount: 1000 },
      ],
    }
    const k = dashboardKpis(d, '2026-10')
    expect(k.investmentGain).toBe(100)
    expect(k.investmentContributions).toBe(200)
    expect(k.investmentWithdrawals).toBe(100)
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
    expect(k.investmentGain).toBe(75)
  })

  it('keeps investment gain when savings and spending accounts are present', () => {
    const d = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'asb', name: 'ASB', category: 'fund' as const, liquid: false, zakat: true, bucket: 'saving' as const, performance: true, archivedAt: null },
        { id: 'versa', name: 'Versa Cash-i', category: 'cash' as const, liquid: true, zakat: true, bucket: 'saving' as const, performance: true, archivedAt: null },
        { id: 'kwsp', name: 'KWSP Syariah', category: 'retirement' as const, liquid: false, zakat: false, performance: true, archivedAt: null },
        { id: 'shopee', name: 'ShopeePay Money+', category: 'cash' as const, liquid: true, zakat: false, bucket: 'spending' as const, performance: true, archivedAt: null },
        { id: 'tng', name: 'TNG GO+', category: 'cash' as const, liquid: true, zakat: false, bucket: 'spending' as const, performance: true, archivedAt: null },
        { id: 'inv', name: 'RIA ASNB', category: 'fund' as const, liquid: false, zakat: false, bucket: 'investment' as const, performance: true, archivedAt: null },
      ],
      balances: [
        { accountId: 'asb', month: '2026-10', amount: 1000 },
        { accountId: 'asb', month: '2026-11', amount: 1150, contribution: 100, withdrawal: 25 },
        { accountId: 'versa', month: '2026-10', amount: 500 },
        { accountId: 'versa', month: '2026-11', amount: 600, contribution: 100 },
        { accountId: 'kwsp', month: '2026-10', amount: 2000 },
        { accountId: 'kwsp', month: '2026-11', amount: 2100 },
        { accountId: 'shopee', month: '2026-10', amount: 100 },
        { accountId: 'shopee', month: '2026-11', amount: 600, contribution: 400 },
        { accountId: 'tng', month: '2026-10', amount: 50 },
        { accountId: 'tng', month: '2026-11', amount: 350, contribution: 250 },
        { accountId: 'inv', month: '2026-10', amount: 3000 },
        { accountId: 'inv', month: '2026-11', amount: 3300, contribution: 150 },
      ],
    }
    const k = dashboardKpis(d, '2026-11')
    expect(k.investmentGain).toBe(150)
    expect(k.investmentContributions).toBe(150)
  })

})
