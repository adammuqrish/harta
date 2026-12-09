import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('plan haul helper spacing', () => {
  it('gives the nisab helper line a top margin', () => {
    const code = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    const line = code.split('\n').find((l) => l.includes('Nisab guna harga emas hari ini')) ?? ''

    expect(line).toContain('mt-2')
  })
})
