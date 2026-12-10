import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from '../data/types'
import { parseImport, shouldWarnBackup, toFileName } from './backup'

describe('backup', () => {
  it('toFileName pads and formats the date', () => {
    expect(toFileName(new Date(2026, 0, 5))).toBe('harta-2026-01-05.json')
  })

  it('parseImport accepts a valid blob', () => {
    expect(parseImport(JSON.stringify(EMPTY_DATA)).version).toBe(1)
  })

  it('parseImport rejects a different version', () => {
    expect(() => parseImport(JSON.stringify({ ...EMPTY_DATA, version: 2 }))).toThrow('versi')
  })

  it('parseImport rejects random json', () => {
    expect(() => parseImport('{"hello":"world"}')).toThrow()
    expect(() => parseImport('not json')).toThrow()
  })

  it('parseImport rejects a row with the wrong shape', () => {
    const broken = {
      ...EMPTY_DATA,
      accounts: [{ id: 'a1', name: 'KWSP', category: 'nonsense' }],
      balances: [{ accountId: 'a1', month: 'Nov', amount: 'lots' }],
    }
    expect(() => parseImport(JSON.stringify(broken))).toThrow()
  })

  it('parseImport rejects a balance that points at no account', () => {
    const orphan = {
      ...EMPTY_DATA,
      balances: [{ accountId: 'missing', month: '2026-11', amount: 100 }],
    }
    expect(() => parseImport(JSON.stringify(orphan))).toThrow()
  })

  it('fills missing settings so an old backup cannot wipe the gold price', () => {
    const old = { version: 1, accounts: [], balances: [] }
    const parsed = parseImport(JSON.stringify(old))
    expect(parsed.settings.goldPerGram).toBeNull()
    expect(parsed.settings.monthlySpend).toBe(0)
    expect(parsed.transactions).toEqual([])
  })

  it('parseImport fills a missing note and relief so the Dashboard can read them', () => {
    const noNote = {
      ...EMPTY_DATA,
      transactions: [{ id: 't1', date: '2026-11-02', kind: 'expense', amount: 12, accountId: null, toAccountId: null, category: 'makan' }],
    }
    const [t] = parseImport(JSON.stringify(noNote)).transactions
    expect(t.note).toBe('')
    expect(t.relief).toBeNull()
    expect(t.note.toLowerCase()).toBe('')
  })

  it('shouldWarnBackup is true when never exported', () => {
    expect(shouldWarnBackup(null, new Date(2026, 10, 13))).toBe(true)
  })

  it('shouldWarnBackup is false within 30 days', () => {
    expect(shouldWarnBackup('2026-11-01T00:00:00.000Z', new Date(2026, 10, 13))).toBe(false)
  })

  it('shouldWarnBackup is true after 30 days', () => {
    expect(shouldWarnBackup('2026-09-01T00:00:00.000Z', new Date(2026, 10, 13))).toBe(true)
  })
})
