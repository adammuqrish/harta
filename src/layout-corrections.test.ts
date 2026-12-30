import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('layout corrections', () => {
  it('keeps search inputs compact while form inputs stay 44px', () => {
    expect(src('./index.css')).toContain('data-compact-input')
    expect(src('./pages/Money.tsx')).toContain('data-compact-input')
    expect(src('./pages/Dashboard.tsx')).toContain('data-compact-input')
  })

  it('uses a dynamic transaction area and fixed budget columns', () => {
    expect(src('./pages/Money.tsx')).not.toContain('max-w-[760px]')
    expect(src('./pages/Budget.tsx')).toContain('grid-cols-[minmax(0,1fr)_auto_7rem]')
  })

  it('uses wrapping cards for account and bucket cards', () => {
    const accounts = src('./pages/Accounts.tsx')

    expect(accounts).toContain('columns-1 gap-4 md:columns-2')
    expect(accounts).not.toContain('xl:columns-3')
    expect(accounts).toContain('break-inside-avoid')
    expect(src('./pages/Bucket.tsx')).toContain('lg:grid-cols-12')
    expect(src('./pages/Bucket.tsx')).toContain('lg:row-span-2')
  })

  it('orders account cards as retirement, fund, debt, cash', () => {
    const accounts = src('./pages/Accounts.tsx')
    const order = accounts.match(/const CATEGORY_DISPLAY_ORDER: Category\[\] = \[([^\]]*)\]/)?.[1] ?? ''

    expect(order.match(/'(retirement|fund|debt|cash)'/g) ?? []).toEqual([
      "'retirement'",
      "'fund'",
      "'debt'",
      "'cash'",
    ])
    expect(accounts).toContain('CATEGORY_DISPLAY_ORDER.map((category) =>')
  })

  it('centres input text with dark native controls', () => {
    const css = src('./index.css')

    expect(css).toContain('color-scheme: dark')
    expect(css).toContain('height: var(--control-height)')
    expect(css).toContain('padding: 0 var(--control-padding-x)')
  })

  it('prevents unintended stretched cards and tight tab rows', () => {
    expect(src('./pages/Accounts.tsx')).toContain('break-inside-avoid')
    expect(src('./pages/Bucket.tsx')).toContain('items-start')
    expect(src('./pages/Plan.tsx')).toContain('<div className="grid gap-4 lg:grid-cols-2">')
    expect(src('./pages/Settings.tsx')).toContain('self-start')
    expect(src('./pages/Products.tsx')).toContain('<Tabs')
  })

  it('puts update inputs on the right of each card', () => {
    expect(src('./pages/Update.tsx')).toContain('balance-card-row')
    expect(src('./pages/Update.tsx')).toContain('justify-between')
  })

  it('sizes the money kind label to its text instead of a quarter of the table', () => {
    const money = src('./pages/Money.tsx')
    const table = money.match(/<table[\s\S]*?<\/table>/)?.[0] ?? ''
    const tableClasses = table.match(/^<table className="([^"]+)"/)?.[1] ?? ''
    const kindClasses = table.match(/<td className="([^"]+)"[^>]*>\s*\{KIND_LABEL\[transaction\.kind\]\}/)?.[1] ?? ''
    const amountClasses = table.match(/<td className="([^"]+)"[^>]*>\s*<MoneyValue/)?.[1] ?? ''
    const noteClasses = table.match(/<td className="([^"]+)"[^>]*>\s*<div data-money/)?.[1] ?? ''

    expect(tableClasses.split(/\s+/)).not.toContain('table-fixed')
    expect(kindClasses.split(/\s+/)).not.toContain('w-full')
    expect(table).not.toContain('<Badge')
    expect(table).not.toContain('<colgroup>')
    expect(amountClasses.split(/\s+/)).toContain('whitespace-nowrap')
    expect(amountClasses.split(/\s+/)).not.toContain('break-words')
    expect(noteClasses.split(/\s+/)).toContain('w-full')
  })
})
