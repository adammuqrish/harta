import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('layout follow-up', () => {
  it('keeps Quick Record inside the viewport with a fixed footer', () => {
    const quick = src('./components/QuickRecord.tsx')

    expect(quick).toContain('h-[100dvh]')
    expect(quick).toContain('max-h-[100dvh]')
    expect(quick).toContain('open:flex')
    expect(quick).toContain('quick-record-footer')
    expect(quick).toContain('min-h-0 flex-1 overflow-y-auto')
  })

  it('uses one focus ring on native inputs', () => {
    const css = src('./index.css')

    expect(css).toContain(':focus-visible')
    expect(css).toContain('outline: 2px solid var(--accent)')
  })

  it('separates transaction badges from notes with consistent row padding', () => {
    const money = src('./pages/Money.tsx')

    expect(money).toContain('min-w-0 w-full py-3 pl-3')
    expect(money).toContain('min-w-0 py-3 pr-0')
    expect(money).not.toContain('className="w-full"')
  })

  it('fills the bucket layout without empty row gaps', () => {
    const bucket = src('./pages/Bucket.tsx')

    expect(bucket).toContain('lg:grid-cols-12')
    expect(bucket).toContain('lg:col-span-4')
    expect(bucket).toContain('lg:col-span-8')
    expect(bucket).toContain('lg:row-span-2')
    expect(bucket).toContain('lg:grid-rows-[auto_1fr]')
  })

  it('stacks update account names and subtitles cleanly', () => {
    const update = src('./pages/Update.tsx')

    expect(update).toContain('flex min-w-0 flex-col gap-1')
    expect(update).toContain('truncate')
    expect(update).toContain('break-words')
  })

  it('uses flowing category cards and a two-column account form', () => {
    const accounts = src('./pages/Accounts.tsx')
    const css = src('./index.css')
    const rowRule = css.match(/\.account-row-button\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(accounts).toContain('columns-1 gap-4 md:columns-2')
    expect(accounts).not.toContain('xl:columns-3')
    expect(accounts).toContain('break-inside-avoid')
    expect(accounts).toContain('account-row-button')
    expect(accounts).toContain('account-form-action')
    expect(accounts).toContain('account-form-footer')
    expect(accounts).toContain('account-form-pair grid grid-cols-1 gap-3 sm:grid-cols-2')
    expect(rowRule).toContain('min-width: 0')
  })

  it('places debt before cash without changing the category list', () => {
    const accounts = src('./pages/Accounts.tsx')
    const order = accounts.match(/const CATEGORY_DISPLAY_ORDER: Category\[\] = \[([\s\S]*?)\n\]/)?.[1] ?? ''

    expect(order.indexOf("'retirement'")).toBeLessThan(order.indexOf("'fund'"))
    expect(order.indexOf("'fund'")).toBeLessThan(order.indexOf("'debt'"))
    expect(order.indexOf("'debt'")).toBeLessThan(order.indexOf("'cash'"))
    expect(src('./data/labels.ts')).toContain("export const CATEGORIES: Category[] = ['retirement', 'fund', 'cash', 'debt']")
  })

  it('keeps settings cards at their content height', () => {
    const settings = src('./pages/Settings.tsx')

    expect(settings).toContain('flex flex-wrap gap-4')
    expect(settings).toContain('w-full self-start md:w-[calc(50%-0.5rem)]')
  })
})
