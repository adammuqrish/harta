import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, Balance } from '../data/types'
import { defaultPerformance, isPerformanceAccount, performanceForMonth } from './performance'

const kwsp: Account = { id: 'k', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const bank: Account = { id: 'b', name: 'BIMB', category: 'cash', liquid: true, zakat: true, archivedAt: null }
const old: Account = { id: 'o', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null }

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
