import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('final dark fixes', () => {
  it('uses dark Quick Record panel', () => {
    const c = readFileSync(new URL('./components/QuickRecord.tsx', import.meta.url), 'utf8')
    expect(c).toContain('bg-[var(--panel)]')
    expect(c).not.toContain('bg-white')
    expect(c).toContain('ui-button-primary')
  })

  it('blurs mixed money lines', () => {
    const p = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    expect(p).toContain('data-money')
    const b = readFileSync(new URL('./pages/Budget.tsx', import.meta.url), 'utf8')
    expect(b).toContain('data-money')
    const u = readFileSync(new URL('./pages/Update.tsx', import.meta.url), 'utf8')
    expect(u).toContain('data-money')
  })

  it('has readable topup button and dark tooltip', () => {
    const d = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')
    expect(d).toContain('ui-button-primary')
    const chart = readFileSync(new URL('./components/NetworthChart.tsx', import.meta.url), 'utf8')
    expect(chart).toContain('var(--panel)')
  })

  it('has no dead Screen import', () => {
    const d = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')
    expect(d).not.toContain('void Screen')
  })
})
