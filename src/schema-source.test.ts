import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('shared schema source', () => {
  it('declares the withdrawal key only once', () => {
    const code = readFileSync(new URL('../shared/schema.js', import.meta.url), 'utf8')
    const matches = code.match(/\bwithdrawal:/g) ?? []
    expect(matches).toHaveLength(1)
  })
})
