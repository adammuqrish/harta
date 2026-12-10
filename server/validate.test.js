import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { validatePayload } from '../shared/schema.js'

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

  it('accepts an optional contribution and performance switch', () => {
    const withFields = {
      ...valid,
      accounts: [{ ...valid.accounts[0], performance: true }],
      balances: [{ ...valid.balances[0], contribution: 1000 }],
    }
    expect(validatePayload(withFields)).toBeNull()
  })

  it('rejects a non-number contribution', () => {
    const bad = { ...valid, balances: [{ ...valid.balances[0], contribution: 'x' }] }
    expect(validatePayload(bad)).toContain('Modal')
  })

  it('rejects a negative contribution', () => {
    const bad = { ...valid, balances: [{ ...valid.balances[0], contribution: -100 }] }
    expect(validatePayload(bad)).toContain('sifar atau lebih')
  })

  it('accepts pots and a bucket on an account', () => {
    const withPot = {
      ...valid,
      accounts: [{ ...valid.accounts[0], bucket: 'saving' }],
      pots: [{ id: 'p1', name: 'Kecemasan', target: 1000, order: 0 }],
    }
    expect(validatePayload(withPot)).toBeNull()
  })

  it('rejects a pot target that is not a number', () => {
    const bad = {
      ...valid,
      pots: [{ id: 'p1', name: 'Kecemasan', target: 'lots', order: 0 }],
    }
    expect(validatePayload(bad)).toContain('Sasaran pot')
  })

  it('rejects an unknown bucket', () => {
    const bad = { ...valid, accounts: [{ ...valid.accounts[0], bucket: 'hidden' }] }
    expect(validatePayload(bad)).toContain('Bucket')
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

  it('accepts a goal with a target', () => {
    const withGoal = {
      ...valid,
      goals: [{ id: 'g1', name: 'RM 1 juta', target: 1000000, targetDate: '2035-01-01' }],
    }
    expect(validatePayload(withGoal)).toBeNull()
  })

  it('rejects a goal with no target', () => {
    const bad = { ...valid, goals: [{ id: 'g1', name: 'Juta', targetDate: '2035-01-01' }] }
    expect(validatePayload(bad)).toContain('Sasaran')
  })

  it('rejects a transaction with a bad date', () => {
    const bad = {
      ...valid,
      transactions: [
        {
          id: 't1',
          date: '13/11/2026',
          kind: 'expense',
          amount: 12,
          accountId: null,
          toAccountId: null,
          category: 'makan',
          note: '',
          relief: null,
        },
      ],
    }
    expect(validatePayload(bad)).toContain('Tarikh transaksi')
  })

  it('rejects a transaction pointing at no account', () => {
    const bad = {
      ...valid,
      transactions: [
        { id: 't1', date: '2026-11-13', kind: 'transfer', amount: 12, accountId: 'a1', toAccountId: 'ghost', category: null, note: '', relief: null },
      ],
    }
    expect(validatePayload(bad)).toContain('akaun yang tiada')
  })

  it('accepts a transaction whose accounts exist or are null', () => {
    const good = {
      ...valid,
      transactions: [
        { id: 't1', date: '2026-11-13', kind: 'transfer', amount: 12, accountId: 'a1', toAccountId: 'a1', category: null, note: '', relief: null },
        { id: 't2', date: '2026-11-13', kind: 'income', amount: 12, accountId: null, toAccountId: null, category: 'gaji', note: '', relief: null },
      ],
    }
    expect(validatePayload(good)).toBeNull()
  })

  it('rejects a 41-character transaction category, relief and budget category', () => {
    const long = 'x'.repeat(41)
    const txn = (extra) => ({
      ...valid,
      transactions: [{ id: 't1', date: '2026-11-13', kind: 'expense', amount: 12, accountId: null, toAccountId: null, category: 'makan', note: '', relief: null, ...extra }],
    })
    expect(validatePayload(txn({ category: long }))).toContain('Kategori terlalu panjang')
    expect(validatePayload(txn({ relief: long }))).toContain('kelegaan')
    expect(validatePayload({ ...valid, budgets: [{ month: '2026-11', category: long, amount: 1 }] })).toContain('bajet terlalu panjang')
  })

  it('accepts a 40-character category', () => {
    const ok = 'x'.repeat(40)
    expect(validatePayload({ ...valid, budgets: [{ month: '2026-11', category: ok, amount: 1 }] })).toBeNull()
  })

  it('rejects a bill payment pointing at no bill', () => {
    const bad = { ...valid, billPayments: [{ billId: 'ghost', month: '2026-11' }] }
    expect(validatePayload(bad)).toContain('bil yang tiada')
  })

  it('rejects a bill due day outside 1 to 31', () => {
    const bad = { ...valid, bills: [{ id: 'b1', name: 'Air', amount: 40, dueDay: 40 }] }
    expect(validatePayload(bad)).toContain('Hari bil')
  })

  it('demo seed has buckets and passes validation', () => {
    const seed = JSON.parse(readFileSync(new URL('./seed.example.json', import.meta.url), 'utf8'))
    expect(seed.accounts.some((a) => a.bucket)).toBe(true)
    expect(seed.pots.every((p) => p.target === 0)).toBe(true)
    expect(validatePayload(seed)).toBeNull()
  })
})
