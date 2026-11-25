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

  it('uses wider grids for account, bucket and update cards', () => {
    const accounts = readFileSync(new URL('./pages/Accounts.tsx', import.meta.url), 'utf8')
    const bucket = readFileSync(new URL('./pages/Bucket.tsx', import.meta.url), 'utf8')
    const update = readFileSync(new URL('./pages/Update.tsx', import.meta.url), 'utf8')

    expect(accounts).toContain('xl:grid-cols-3')
    expect(bucket).toContain('lg:grid-cols-2')
    expect(update).toContain('2xl:grid-cols-4')
  })

  it('uses two-column grids in plan and settings', () => {
    const plan = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    const settings = readFileSync(new URL('./pages/Settings.tsx', import.meta.url), 'utf8')

    expect(plan).toContain('lg:grid-cols-2')
    expect(settings).toContain('md:grid-cols-2')
  })

  it('shows product platforms as tabs in a three-column grid', () => {
    const products = readFileSync(new URL('./pages/Products.tsx', import.meta.url), 'utf8')

    expect(products).toContain('aria-pressed')
    expect(products).toContain('lg:grid-cols-3')
    expect(products).toContain('min-h-11')
  })

  it('keeps all four plan cards inside the two-column grid', () => {
    const plan = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    const grid = plan.match(/<div className="grid gap-4 lg:grid-cols-2">([\s\S]*?)\n      <\/div>/)?.[1] ?? ''

    expect(grid).toContain('Semakan')
    expect(grid).toContain('Kalkulator zakat')
    expect(grid).toContain('Berapa lama duit tahan')
    expect(grid).toContain('Matlamat')
  })
})
