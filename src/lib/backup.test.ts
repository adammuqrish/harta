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
