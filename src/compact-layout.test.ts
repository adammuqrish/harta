import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('compact layout', () => {
  it('gives every input readable horizontal padding and a 44px target', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')

    expect(css).toContain('padding-left: 12px')
    expect(css).toContain('padding-right: 12px')
    expect(css).toContain('min-height: 44px')
  })

  it('uses tighter dashboard spacing and a shorter chart', () => {
    const dashboard = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')

    expect(dashboard).toContain('space-y-3')
    expect(dashboard).not.toContain('space-y-4')
    expect(dashboard).toContain('h-[180px]')
  })

  it('uses compact grids in budget and money', () => {
    const budget = readFileSync(new URL('./pages/Budget.tsx', import.meta.url), 'utf8')
    const money = readFileSync(new URL('./pages/Money.tsx', import.meta.url), 'utf8')

    expect(budget).toContain('md:grid-cols-2')
    expect(budget).toContain('lg:grid-cols-2')
    expect(money).toContain('gap-3')
  })
})
