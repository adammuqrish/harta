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
})
