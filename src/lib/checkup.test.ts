import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account } from '../data/types'
import { checkup } from './checkup'

const versa: Account = { id: 'v', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true, archivedAt: null }
const asb: Account = { id: 'a', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null }
const kwsp: Account = { id: 'k', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const car: Account = { id: 'c', name: 'PTPTN', category: 'debt', liquid: false, zakat: false, archivedAt: null }

function data(accounts: Account[], balances: { accountId: string; amount: number }[]) {
  return {
    ...EMPTY_DATA,
    accounts,
    balances: balances.map((b) => ({ accountId: b.accountId, month: '2026-11', amount: b.amount })),
  }
}

const ids = (findings: { id: string }[]) => findings.map((f) => f.id)

describe('checkup', () => {
  it('asks for data when there is nothing', () => {
    expect(ids(checkup(EMPTY_DATA, '2026-11', 2000))).toEqual(['empty'])
  })

  it('warns when one product holds more than half the assets', () => {
    const d = data([versa, asb], [
      { accountId: 'v', amount: 8000 },
      { accountId: 'a', amount: 2000 },
    ])
    const finding = checkup(d, '2026-11', 1000).find((f) => f.id === 'concentration')
    expect(finding?.level).toBe('warning')
    expect(finding?.detail).toContain('80%')
  })

  it('stays quiet about concentration when it is below half', () => {
    const d = data([versa, asb, kwsp], [
      { accountId: 'v', amount: 4000 },
      { accountId: 'a', amount: 3000 },
      { accountId: 'k', amount: 3000 },
    ])
    expect(ids(checkup(d, '2026-11', 1000))).not.toContain('concentration')
  })

  it('warns when cash lasts less than six months of spending', () => {
    const d = data([versa], [{ accountId: 'v', amount: 3000 }])
    const finding = checkup(d, '2026-11', 1000).find((f) => f.id === 'runway')
    expect(finding?.level).toBe('warning')
  })

  it('does not warn about runway when spending is unknown', () => {
    const d = data([versa], [{ accountId: 'v', amount: 3000 }])
    expect(ids(checkup(d, '2026-11', 0))).not.toContain('runway')
  })

  it('warns when debt is bigger than the money you can reach', () => {
    const d = data([versa, car], [
      { accountId: 'v', amount: 1000 },
      { accountId: 'c', amount: 5000 },
    ])
    expect(checkup(d, '2026-11', 100).find((f) => f.id === 'debt')?.level).toBe('warning')
  })

  it('writes money with thousand separators in the debt note', () => {
    const d = data([versa, car], [
      { accountId: 'v', amount: 11811.63 },
      { accountId: 'c', amount: 24068.9 },
    ])
    const detail = checkup(d, '2026-11', 100).find((f) => f.id === 'debt')?.detail
    expect(detail).toContain('RM 24,068.90')
    expect(detail).toContain('RM 11,811.63')
  })

  it('notes when everything sits in one asset type', () => {
    const d = data([versa], [{ accountId: 'v', amount: 3000 }])
    expect(checkup(d, '2026-11', 100).find((f) => f.id === 'variety')?.level).toBe('info')
  })

  it('says the basics are in place when nothing is off', () => {
    const d = data([versa, asb, kwsp], [
      { accountId: 'v', amount: 9000 },
      { accountId: 'a', amount: 5000 },
      { accountId: 'k', amount: 4000 },
    ])
    const findings = checkup(d, '2026-11', 1000)
    expect(findings.some((f) => f.id === 'healthy')).toBe(true)
  })
})
