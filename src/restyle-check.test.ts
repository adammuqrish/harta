import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('expenses restyle', () => {
  it('uses fin components and full search', () => {
    const money = readFileSync(new URL('./pages/Money.tsx', import.meta.url), 'utf8')
    expect(money).toContain('fin-ui')
    expect(money).toContain('toAccountId')
    expect(money).toContain('accountId')
  })

  it('restyles investment pages', () => {
    for (const f of ['Update.tsx', 'Bucket.tsx', 'Accounts.tsx', 'Products.tsx']) {
      const code = readFileSync(new URL('./pages/' + f, import.meta.url), 'utf8')
      expect(code).toContain('fin-ui')
      expect(code).not.toContain('WinIcon')
    }
  })

  it('restyles goals and utilities', () => {
    for (const f of ['Plan.tsx', 'More.tsx', 'Settings.tsx']) {
      const code = readFileSync(new URL('./pages/' + f, import.meta.url), 'utf8')
      expect(code).toContain('fin-ui')
    }
    const chart = readFileSync(new URL('./components/NetworthChart.tsx', import.meta.url), 'utf8')
    expect(chart).not.toContain('#4cc38a')
  })
})
