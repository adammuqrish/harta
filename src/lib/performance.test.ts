import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Balance } from '../data/types'
import { allTimePerformance, annualPerformance, defaultPerformance, isAnnualAccount, isPerformanceAccount, performanceForMonth, reviewPerformance } from './performance'

const kwsp: Account = { id: 'k', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const bank: Account = { id: 'b', name: 'BIMB', category: 'cash', liquid: true, zakat: true, archivedAt: null }
const old: Account = { id: 'o', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null }
const stash: Account = { id: 's', name: 'StashAway', category: 'fund', liquid: false, zakat: true, bucket: 'investment', performance: true, archivedAt: null }
const versa: Account = { id: 'v', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true, bucket: 'saving', performance: true, archivedAt: null }
const shopee: Account = { id: 'shopee', name: 'ShopeePay Money+', category: 'cash', liquid: true, zakat: false, bucket: 'spending', performance: true, archivedAt: null }
const tng: Account = { id: 'tng', name: 'TNG GO+', category: 'cash', liquid: true, zakat: false, bucket: 'spending', performance: true, archivedAt: null }
const loan: Account = { id: 'loan', name: 'Loan', category: 'debt', liquid: false, zakat: false, bucket: 'investment', archivedAt: null }
const ptptn: Account = { id: 'p', name: 'PTPTN Simpanan', category: 'fund', liquid: false, zakat: true, archivedAt: null }

function data(accounts: Account[], balances: Balance[]) {
  return { ...EMPTY_DATA, accounts, balances }
}

describe('performance', () => {
  it('defaults on for retirement and fund, off for cash and debt', () => {
    expect(defaultPerformance('retirement')).toBe(true)
    expect(defaultPerformance('fund')).toBe(true)
    expect(defaultPerformance('cash')).toBe(false)
    expect(defaultPerformance('debt')).toBe(false)
  })

  it('treats an account with no performance field as its category default', () => {
    expect(isPerformanceAccount(old)).toBe(true)
    expect(isPerformanceAccount(bank)).toBe(false)
  })

  it('adds a non-zero withdrawal back into gain', () => {
    const out = performanceForMonth(
      data([kwsp], [
        { accountId: 'k', month: '2026-10', amount: 10000 },
        { accountId: 'k', month: '2026-11', amount: 11000, contribution: 1000, withdrawal: 500 },
      ]),
      '2026-11',
    )
    expect(out.rows[0]).toEqual({ accountId: 'k', name: 'KWSP', change: 1000, contribution: 1000, withdrawal: 500, gain: 500 })
    expect(out.gain).toBe(500)
  })

  it('subtracts the contribution from the balance change', () => {
    const out = performanceForMonth(
      data([kwsp], [
        { accountId: 'k', month: '2026-10', amount: 10000 },
        { accountId: 'k', month: '2026-11', amount: 11200, contribution: 1000 },
      ]),
      '2026-11',
    )
    expect(out.rows[0]).toEqual({ accountId: 'k', name: 'KWSP', change: 1200, contribution: 1000, withdrawal: 0, gain: 200 })
    expect(out.gain).toBe(200)
  })

  it('treats a missing contribution as zero', () => {
    const out = performanceForMonth(
      data([kwsp], [
        { accountId: 'k', month: '2026-10', amount: 10000 },
        { accountId: 'k', month: '2026-11', amount: 10500 },
      ]),
      '2026-11',
    )
    expect(out.rows[0].gain).toBe(500)
  })

  it('gives zero gain when a new account is funded entirely by contribution', () => {
    const out = performanceForMonth(
      data([kwsp], [{ accountId: 'k', month: '2026-11', amount: 1000, contribution: 1000 }]),
      '2026-11',
    )
    expect(out.rows[0].gain).toBe(0)
  })

  it('skips a first-ever balance when no contribution is recorded', () => {
    const out = performanceForMonth(
      data([kwsp], [{ accountId: 'k', month: '2026-11', amount: 10000 }]),
      '2026-11',
    )
    expect(out.rows).toEqual([])
    expect(out.gain).toBe(0)
  })

  it('keeps a loss negative', () => {
    const out = performanceForMonth(
      data([kwsp], [
        { accountId: 'k', month: '2026-10', amount: 10000 },
        { accountId: 'k', month: '2026-11', amount: 9500, contribution: 0 },
      ]),
      '2026-11',
    )
    expect(out.rows[0].gain).toBe(-500)
  })

  it('ignores accounts whose switch is off', () => {
    const out = performanceForMonth(
      data([bank], [
        { accountId: 'b', month: '2026-10', amount: 1000 },
        { accountId: 'b', month: '2026-11', amount: 1200, contribution: 200 },
      ]),
      '2026-11',
    )
    expect(out.rows).toEqual([])
    expect(out.gain).toBe(0)
  })

  it('drops an account from its archive month onwards', () => {
    const archived: Account = { ...kwsp, archivedAt: '2026-11' }
    const out = performanceForMonth(
      data([archived], [{ accountId: 'k', month: '2026-10', amount: 10000 }]),
      '2026-11',
    )
    expect(out.rows).toEqual([])
  })
})

describe('reviewPerformance', () => {
  it('keeps an investment account with no balances, flagged as missing data', () => {
    const out = reviewPerformance(data([stash], []), '2026-11')
    expect(out.rows).toEqual([{
      accountId: 's',
      name: 'StashAway',
      balance: 0,
      previous: 0,
      contribution: 0,
      withdrawal: 0,
      gain: 0,
      percent: null,
      hasBalance: false,
    }])
    expect(out.totals).toEqual({ gain: 0, contributions: 0, withdrawals: 0, previous: 0, percent: null })
  })

  it('excludes spending wallets and debt accounts', () => {
    const out = reviewPerformance(
      data([stash, versa, shopee, tng, loan], [
        { accountId: 'shopee', month: '2026-10', amount: 100 },
        { accountId: 'shopee', month: '2026-11', amount: 600, contribution: 500 },
        { accountId: 'tng', month: '2026-10', amount: 50 },
        { accountId: 'tng', month: '2026-11', amount: 300, contribution: 250 },
        { accountId: 'loan', month: '2026-10', amount: 9000 },
        { accountId: 'loan', month: '2026-11', amount: 9500 },
        { accountId: 'v', month: '2026-10', amount: 500 },
        { accountId: 'v', month: '2026-11', amount: 600, contribution: 100 },
      ]),
      '2026-11',
    )
    expect(out.rows.map((row) => row.accountId)).toEqual(['s', 'v'])
  })

  it('computes a signed percent from gain over the previous balance', () => {
    const out = reviewPerformance(
      data([stash, versa], [
        { accountId: 's', month: '2026-10', amount: 10000 },
        { accountId: 's', month: '2026-11', amount: 10200 },
        { accountId: 'v', month: '2026-10', amount: 500 },
        { accountId: 'v', month: '2026-11', amount: 450 },
      ]),
      '2026-11',
    )
    expect(out.rows[0].gain).toBe(200)
    expect(out.rows[0].percent).toBeCloseTo(0.02)
    expect(out.rows[1].gain).toBe(-50)
    expect(out.rows[1].percent).toBeCloseTo(-0.1)
  })

  it('uses a null percent, never NaN, when the previous balance is zero', () => {
    const out = reviewPerformance(
      data([versa], [{ accountId: 'v', month: '2026-11', amount: 1000, contribution: 1000 }]),
      '2026-11',
    )
    expect(out.rows[0].previous).toBe(0)
    expect(out.rows[0].gain).toBe(0)
    expect(out.rows[0].percent).toBeNull()
    expect(out.totals.percent).toBeNull()
  })

  it('sums rows into totals that share one gain formula', () => {
    const out = reviewPerformance(
      data([stash, versa, old], [
        { accountId: 's', month: '2026-10', amount: 10000 },
        { accountId: 's', month: '2026-11', amount: 11200, contribution: 1000, withdrawal: 500 },
        { accountId: 'v', month: '2026-10', amount: 500 },
        { accountId: 'v', month: '2026-11', amount: 450 },
      ]),
      '2026-11',
    )
    expect(out.totals.gain).toBe(out.rows.reduce((sum, row) => sum + (row.gain ?? 0), 0))
    expect(out.totals.contributions).toBe(out.rows.reduce((sum, row) => sum + row.contribution, 0))
    expect(out.totals.withdrawals).toBe(out.rows.reduce((sum, row) => sum + row.withdrawal, 0))
    expect(out.totals.previous).toBe(out.rows.reduce((sum, row) => sum + row.previous, 0))
    expect(out.totals.percent).toBeCloseTo(out.totals.gain / out.totals.previous)
    expect(out.rows[2].hasBalance).toBe(false)
  })
})

describe('allTimePerformance', () => {
  it('excludes the first month flows and uses that first balance as the denominator', () => {
    const out = allTimePerformance(
      data([stash], [
        { accountId: 's', month: '2026-09', amount: 1000, contribution: 1000 },
        { accountId: 's', month: '2026-10', amount: 1250, contribution: 200 },
        { accountId: 's', month: '2026-11', amount: 1400, contribution: 100 },
      ]),
      '2026-11',
    )
    expect(out.rows[0].previous).toBe(1000)
    expect(out.rows[0].contribution).toBe(300)
    expect(out.rows[0].withdrawal).toBe(0)
    expect(out.rows[0].gain).toBe(100)
    expect(out.rows[0].percent).toBeCloseTo(0.1)
    expect(out.totals.percent).toBeCloseTo(0.1)
  })

  it('adds later withdrawals back into the gain', () => {
    const out = allTimePerformance(
      data([stash], [
        { accountId: 's', month: '2026-09', amount: 1000, withdrawal: 900 },
        { accountId: 's', month: '2026-10', amount: 700, withdrawal: 400 },
        { accountId: 's', month: '2026-11', amount: 900, contribution: 100, withdrawal: 200 },
      ]),
      '2026-11',
    )
    expect(out.rows[0].withdrawal).toBe(600)
    expect(out.rows[0].contribution).toBe(100)
    expect(out.rows[0].gain).toBe(400)
    expect(out.rows[0].percent).toBeCloseTo(0.4)
  })

  it('gives zero gain for an account with a single balance row', () => {
    const current = allTimePerformance(
      data([stash], [{ accountId: 's', month: '2026-11', amount: 1000 }]),
      '2026-11',
    )
    expect(current.rows).toHaveLength(1)
    expect(current.rows[0].gain).toBe(0)
    expect(current.rows[0].percent).toBeCloseTo(0)

    const carried = allTimePerformance(
      data([stash], [{ accountId: 's', month: '2026-09', amount: 1000 }]),
      '2026-11',
    )
    expect(carried.rows[0].gain).toBe(0)
  })

  it('uses a null percent when the first balance is zero and excludes funds without a bucket', () => {
    const out = allTimePerformance(
      data([stash, ptptn, shopee, tng, loan], [
        { accountId: 's', month: '2026-10', amount: 0 },
        { accountId: 's', month: '2026-11', amount: 100 },
        { accountId: 'p', month: '2026-11', amount: 500 },
        { accountId: 'shopee', month: '2026-11', amount: 500 },
        { accountId: 'tng', month: '2026-11', amount: 500 },
        { accountId: 'loan', month: '2026-11', amount: 500 },
      ]),
      '2026-11',
    )
    expect(out.rows.map((row) => row.accountId)).toEqual(['s'])
    expect(out.rows[0].gain).toBe(100)
    expect(out.rows[0].percent).toBeNull()
    expect(out.totals.percent).toBeNull()
  })

  it('includes a saving performance account but drops a fund with no bucket', () => {
    const out = allTimePerformance(
      data([stash, versa, ptptn], [
        { accountId: 's', month: '2026-10', amount: 1000 },
        { accountId: 's', month: '2026-11', amount: 1100 },
        { accountId: 'v', month: '2026-10', amount: 500 },
        { accountId: 'v', month: '2026-11', amount: 600, contribution: 100 },
        { accountId: 'p', month: '2026-10', amount: 2000 },
        { accountId: 'p', month: '2026-11', amount: 2100 },
      ]),
      '2026-11',
    )
    expect(out.rows.map((row) => row.name)).toEqual(['StashAway', 'Versa Cash-i'])
  })

  it('drops archived accounts and sums totals with the total first balance', () => {
    const archived: Account = { ...stash, id: 'arch', name: 'Archived', archivedAt: '2026-11' }
    const empty: Account = { ...stash, id: 'empty', name: 'Empty' }
    const out = allTimePerformance(
      data([stash, versa, archived, empty], [
        { accountId: 's', month: '2026-09', amount: 1000 },
        { accountId: 's', month: '2026-11', amount: 1100 },
        { accountId: 'v', month: '2026-09', amount: 3000 },
        { accountId: 'v', month: '2026-11', amount: 2800 },
        { accountId: 'arch', month: '2026-09', amount: 500 },
      ]),
      '2026-11',
    )
    expect(out.rows.map((row) => row.accountId)).toEqual(['s', 'v'])
    expect(out.totals.gain).toBe(-100)
    expect(out.totals.previous).toBe(4000)
    expect(out.totals.percent).toBeCloseTo(-0.025)
    expect(out.totals.contributions).toBe(0)
    expect(out.totals.withdrawals).toBe(0)
  })
})

describe('annual dividend review', () => {
  const asb: Account = { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'saving', archivedAt: null }
  const ria: Account = { id: 'ria', name: 'RIA ASNB', category: 'fund', liquid: false, zakat: false, bucket: 'investment', performance: true, archivedAt: null }
  const versa: Account = { id: 'versa', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true, bucket: 'saving', performance: true, archivedAt: null }

  it('classifies retirement and fund savings as annual, the rest as monthly', () => {
    expect(isAnnualAccount(kwsp)).toBe(true)
    expect(isAnnualAccount(asb)).toBe(true)
    expect(isAnnualAccount(ria)).toBe(false)
    expect(isAnnualAccount(versa)).toBe(false)

    const input = data([kwsp, asb, ria, versa], [
      { accountId: 'kwsp', month: '2026-11', amount: 1000 },
      { accountId: 'kwsp', month: '2026-12', amount: 1010 },
      { accountId: 'asb', month: '2026-11', amount: 2000 },
      { accountId: 'asb', month: '2026-12', amount: 2010 },
      { accountId: 'ria', month: '2026-11', amount: 300 },
      { accountId: 'ria', month: '2026-12', amount: 310 },
      { accountId: 'versa', month: '2026-11', amount: 500 },
      { accountId: 'versa', month: '2026-12', amount: 510 },
    ])
    expect(reviewPerformance(input, '2026-12').rows.map((row) => row.accountId)).toEqual(['ria', 'versa'])
    expect(annualPerformance(input, '2026-12').rows.map((row) => row.accountId)).toEqual(['k', 'asb'])
  })

  it('computes a year-to-date gain with contributions and withdrawals since January', () => {
    const out = annualPerformance(
      data([asb], [
        { accountId: 'asb', month: '2025-12', amount: 1000 },
        { accountId: 'asb', month: '2026-01', amount: 1100, contribution: 100 },
        { accountId: 'asb', month: '2026-06', amount: 1400, contribution: 200, withdrawal: 50 },
        { accountId: 'asb', month: '2026-12', amount: 1600, contribution: 150, withdrawal: 100 },
      ]),
      '2026-12',
    )
    expect(out.rows[0].previous).toBe(1000)
    expect(out.rows[0].contribution).toBe(450)
    expect(out.rows[0].withdrawal).toBe(150)
    expect(out.rows[0].hasBaseline).toBe(true)
    expect(out.rows[0].gain).toBe(300)
    expect(out.rows[0].percent).toBeCloseTo(0.3)
    expect(out.totals.gain).toBe(300)
  })

  it('leaves gain and percent null when the previous December balance is missing', () => {
    const out = annualPerformance(
      data([asb], [{ accountId: 'asb', month: '2026-12', amount: 500, contribution: 500 }]),
      '2026-12',
    )
    expect(out.rows[0].hasBaseline).toBe(false)
    expect(out.rows[0].previous).toBe(0)
    expect(out.rows[0].gain).toBeNull()
    expect(out.rows[0].percent).toBeNull()
    expect(out.totals.gain).toBeNull()
    expect(out.totals.percent).toBeNull()
  })
})
