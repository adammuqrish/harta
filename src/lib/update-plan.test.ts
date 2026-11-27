import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import type { Account, HartaData } from '../data/types'
import { balanceUpdatesToSave } from './update-plan'

const kwsp: Account = { id: 'k', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null }
const bank: Account = { id: 'b', name: 'BIMB', category: 'cash', liquid: true, zakat: true, archivedAt: null }

const saved: HartaData = {
  ...EMPTY_DATA,
  accounts: [kwsp],
  balances: [{ accountId: 'k', month: '2026-11', amount: 11200, contribution: 1000 }],
}

describe('balanceUpdatesToSave', () => {
  it('keeps a saved contribution when only the balance changes', () => {
    expect(balanceUpdatesToSave(saved, '2026-11', [kwsp], { k: '11300' }, {})).toEqual([
      { accountId: 'k', month: '2026-11', amount: 11300, contribution: 1000, withdrawal: 0 },
    ])
  })

  it('saves a contribution-only edit with the saved balance', () => {
    expect(balanceUpdatesToSave(saved, '2026-11', [kwsp], {}, { k: '1200' })).toEqual([
      { accountId: 'k', month: '2026-11', amount: 11200, contribution: 1200, withdrawal: 0 },
    ])
  })

  it('skips an account that was not touched', () => {
    expect(balanceUpdatesToSave(saved, '2026-11', [kwsp], {}, {})).toEqual([])
  })

  it('ignores a contribution edit on a performance-off account', () => {
    const data = {
      ...EMPTY_DATA,
      accounts: [bank],
      balances: [{ accountId: 'b', month: '2026-11', amount: 500 }],
    }
    expect(balanceUpdatesToSave(data, '2026-11', [bank], { b: '600' }, { b: '100' })).toEqual([
      { accountId: 'b', month: '2026-11', amount: 600 },
    ])
  })

  it('cannot save a contribution without a balance to attach it to', () => {
    expect(balanceUpdatesToSave(EMPTY_DATA, '2026-11', [kwsp], {}, { k: '1000' })).toEqual([])
  })

  it('skips an invalid balance', () => {
    expect(balanceUpdatesToSave(saved, '2026-11', [kwsp], { k: '' }, {})).toEqual([])
  })

  it('skips an invalid contribution instead of erasing it', () => {
    expect(balanceUpdatesToSave(saved, '2026-11', [kwsp], { k: '11300' }, { k: 'bad' })).toEqual([])
  })
})
