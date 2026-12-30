import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('global design system', () => {
  it('defines one control and spacing scale', () => {
    const css = src('./index.css')

    expect(css).toContain('--control-height: 44px')
    expect(css).toContain('--control-padding-x: 12px')
    expect(css).toContain('--harta-space-2: 8px')
    expect(css).toContain('--harta-space-3: 12px')
    expect(css).toContain('--harta-space-4: 16px')
    expect(css).toContain('.ui-control')
    expect(css).toContain('.ui-card')
    expect(css).toContain('.ui-badge')
  })

  it('uses shared control classes in forms and navigation', () => {
    expect(src('./components/ui.tsx')).toContain('ui-button')
    expect(src('./components/ui.tsx')).toContain('ui-badge')
    expect(src('./components/ui.tsx')).toContain('ui-card')
    expect(src('./components/QuickRecord.tsx')).toContain('ui-control')
    expect(src('./components/FinShell.tsx')).toContain('aria-live="polite"')
    expect(src('./components/FinShell.tsx')).not.toContain('ui-badge')
  })

  it('avoids stretched cards and cramped page grids', () => {
    expect(src('./pages/Budget.tsx')).toContain('items-start')
    expect(src('./pages/Budget.tsx')).toContain('lg:grid-cols-2')
    expect(src('./pages/Products.tsx')).toContain('items-start')
    expect(src('./pages/Update.tsx')).not.toContain('className="h-full"')
    expect(src('./pages/Dashboard.tsx')).toContain('items-start')
  })

  it('keeps the badge rule while the shell status stays quiet', () => {
    const css = src('./index.css')
    const badgeRule = css.match(/\.ui-badge\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(badgeRule).not.toContain('display:')
    expect(src('./components/ui.tsx')).toContain('inline-flex ui-badge')
    expect(src('./components/FinShell.tsx')).toContain('Menyimpan...')
    expect(src('./components/FinShell.tsx')).not.toContain('ui-badge')
  })

  it('uses compact search and small controls consistently', () => {
    const css = src('./index.css')
    const searchRule = css.match(/\.ui-search\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(searchRule).toContain('height: var(--control-height-sm)')
    expect(css).toContain(':not(.ui-control-sm)')
    expect(css).toContain('cursor: pointer')
    expect(css).toContain('.ui-button:hover')
  })

  it('moves the search focus ring to the whole search box', () => {
    const css = src('./index.css')
    const wrapRule = css.match(/\.ui-search:has\(> input:focus-visible\)\s*\{([^}]*)\}/s)?.[1] ?? ''
    const inputRule = css.match(/\.ui-search > input:focus-visible\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(wrapRule).toContain('outline: 2px solid var(--accent)')
    expect(wrapRule).toContain('outline-offset: 1px')
    expect(inputRule).toContain('outline: none')
  })

  it('keeps mobile tables and inputs inside their containers', () => {
    expect(src('./pages/Money.tsx')).toContain('<table className="w-full text-sm">')
    expect(src('./pages/Money.tsx')).toContain('truncate')
    expect(src('./pages/Update.tsx')).toContain('shrink-0')
    expect(src('./pages/Bucket.tsx')).toContain('w-[min(130px,100%)]')
  })

  it('provides visible focus and named search fields', () => {
    const css = src('./index.css')
    const searchInputRule = css.match(/\.ui-search input\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(searchInputRule).not.toContain('outline: none')
    expect(css).toContain('outline: 2px solid var(--accent)')
    expect(src('./pages/Money.tsx')).toContain('aria-label="Cari transaksi"')
    expect(src('./pages/Dashboard.tsx')).toContain('aria-label="Cari transaksi"')
  })

  it('uses a focus-trapped Radix dialog for Quick Record', () => {
    const quick = src('./components/QuickRecord.tsx')

    expect(quick).toContain('Dialog.Root')
    expect(quick).toContain('Dialog.Content')
    expect(quick).toContain('Dialog.Title')
    expect(quick).toContain('Dialog.Description')
    expect(quick).not.toContain('<dialog')
    expect(quick).not.toContain('showModal()')
  })
})
