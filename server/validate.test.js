import { describe, expect, it } from 'vitest'
import { validatePayload } from './validate.js'

const valid = {
  version: 1,
  settings: {},
  accounts: [
    { id: 'a1', name: 'KWSP', category: 'retirement', liquid: false, zakat: true, archivedAt: null },
  ],
  balances: [{ accountId: 'a1', month: '2026-11', amount: 100 }],
  goals: [],
}

describe('validatePayload', () => {
  it('accepts a good payload', () => {
    expect(validatePayload(valid)).toBeNull()
  })

  it('rejects an unknown category', () => {
    const bad = { ...valid, accounts: [{ ...valid.accounts[0], category: 'saham' }] }
    expect(validatePayload(bad)).toContain('Kategori')
  })

  it('rejects a balance pointing at no account', () => {
    const bad = { ...valid, balances: [{ accountId: 'ghost', month: '2026-11', amount: 1 }] }
    expect(validatePayload(bad)).toContain('akaun yang tiada')
  })

  it('rejects a bad month', () => {
    const bad = { ...valid, balances: [{ accountId: 'a1', month: 'Nov', amount: 1 }] }
    expect(validatePayload(bad)).toContain('Bulan')
  })

  it('rejects a non-number amount', () => {
    const bad = { ...valid, balances: [{ accountId: 'a1', month: '2026-11', amount: 'lots' }] }
    expect(validatePayload(bad)).toContain('nombor')
  })

  it('rejects duplicate ids', () => {
    const bad = { ...valid, accounts: [valid.accounts[0], valid.accounts[0]] }
    expect(validatePayload(bad)).toContain('berulang')
  })

  it('rejects a duplicate balance row', () => {
    const bad = { ...valid, balances: [valid.balances[0], valid.balances[0]] }
    expect(validatePayload(bad)).toContain('berganda')
  })
})
