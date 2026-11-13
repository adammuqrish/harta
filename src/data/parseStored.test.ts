import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from './types'
import { parseStored } from './parseStored'

describe('parseStored', () => {
  it('treats a missing blob as a fresh start, not a failure', () => {
    const result = parseStored(null)
    expect(result.failed).toBe(false)
    expect(result.data.accounts).toEqual([])
  })

  it('reads a valid blob', () => {
    const stored = JSON.stringify({ ...EMPTY_DATA, accounts: [] })
    const result = parseStored(stored)
    expect(result.failed).toBe(false)
    expect(result.data.version).toBe(1)
  })

  it('reports garbage as failed so it is never overwritten', () => {
    expect(parseStored('not json').failed).toBe(true)
    expect(parseStored('{"hello":1}').failed).toBe(true)
  })
})
