import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('compact layout', () => {
  it('gives every input readable horizontal padding and a 44px target', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')

    expect(css).toContain('padding: 0 var(--control-padding-x)')
    expect(css).toContain('min-height: var(--control-height)')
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

    expect(budget).toContain('lg:grid-cols-2')
    expect(money).toContain('gap-3')
  })

  it('uses wider columns and grids for account, bucket and update cards', () => {
    const accounts = readFileSync(new URL('./pages/Accounts.tsx', import.meta.url), 'utf8')
    const bucket = readFileSync(new URL('./pages/Bucket.tsx', import.meta.url), 'utf8')
    const update = readFileSync(new URL('./pages/Update.tsx', import.meta.url), 'utf8')

    expect(accounts).toContain('columns-1 gap-4 md:columns-2')
    expect(accounts).not.toContain('xl:columns-3')
    expect(bucket).toContain('lg:grid-cols-12')
    expect(update).toContain('2xl:columns-4')
  })

  it('uses the display order for cards and the category list for the form', () => {
    const accounts = readFileSync(new URL('./pages/Accounts.tsx', import.meta.url), 'utf8')
    const cardList = accounts.match(/<div className="columns-1 gap-4 md:columns-2">([\s\S]*?)\n      <\/div>/)?.[1] ?? ''

    expect(cardList).toContain('CATEGORY_DISPLAY_ORDER.map((category) =>')
    expect(cardList).not.toContain('CATEGORIES.map')
    expect(accounts).toContain('{CATEGORIES.map((c) => (')
  })

  it('uses two-column grids in plan and settings', () => {
    const plan = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    const settings = readFileSync(new URL('./pages/Settings.tsx', import.meta.url), 'utf8')

    expect(plan).toContain('lg:grid-cols-2')
    expect(settings).toContain('flex flex-wrap gap-4')
  })

  it('shows product platforms as tabs in a three-column grid', () => {
    const products = readFileSync(new URL('./pages/Products.tsx', import.meta.url), 'utf8')

    expect(products).toContain('aria-pressed')
    expect(products).toContain('lg:grid-cols-3')
    expect(products).toContain('ui-button')
  })

  it('keeps all four plan cards inside the two-column grid', () => {
    const plan = readFileSync(new URL('./pages/Plan.tsx', import.meta.url), 'utf8')
    const grid = plan.match(/<div className="grid items-start gap-4 lg:grid-cols-2">([\s\S]*?)\n      <\/div>/)?.[1] ?? ''

    expect(grid).toContain('Semakan')
    expect(grid).toContain('Kalkulator zakat')
    expect(grid).toContain('Berapa lama duit tahan')
    expect(grid).toContain('Matlamat')
  })
})
