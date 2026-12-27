import { describe, expect, it } from 'vitest'
import { parseAmount } from './amounts'

describe('parseAmount', () => {
  it('reads a plain number', () => {
    expect(parseAmount('80000')).toBe(80000)
  })

  it('treats an empty field as no data', () => {
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('   ')).toBeNull()
  })

  it('rejects words', () => {
    expect(parseAmount('abc')).toBeNull()
  })

  it('turns a minus into a plain balance', () => {
    expect(parseAmount('-45000')).toBe(45000)
  })

  it('reads comma and space grouped amounts', () => {
    expect(parseAmount('1,234.50')).toBe(1234.5)
    expect(parseAmount('1 234.50')).toBe(1234.5)
    expect(parseAmount('RM1,234.50')).toBe(1234.5)
    expect(parseAmount('rm 12 345.67')).toBe(12345.67)
    expect(parseAmount('-RM 1,234.50')).toBe(1234.5)
  })

  it('rejects malformed amounts', () => {
    expect(parseAmount('RM')).toBeNull()
    expect(parseAmount('1.2.3')).toBeNull()
    expect(parseAmount('1,234abc')).toBeNull()
    expect(parseAmount('--5')).toBeNull()
  })
})
