import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { load } from 'cheerio'
import { describe, expect, it } from 'vitest'
import Budget from './pages/Budget'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import { EXPENSE_CATEGORIES } from './data/labels'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('confirmed responsive UI defects', () => {
  it('keeps short search copy while preserving the search accessible name', () => {
    const $ = load(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Money))))
    const input = $('.ui-search input')

    expect(input.attr('placeholder')).toBe('Cari')
    expect(input.attr('aria-label')).toBe('Cari transaksi')
  })

  it('shows Cari once in each transaction search box', () => {
    for (const [Page, id] of [
      [Money, 'money-transaction-search'],
      [Dashboard, 'dashboard-transaction-search'],
    ] as const) {
      const $ = load(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page))))
      const search = $(`#${id}`).closest('.ui-search')
      const labels = search.find('label').map((_, el) => $(el).text()).get()

      expect(labels).not.toContain('Cari')
      expect(search.find(`#${id}`).attr('placeholder')).toBe('Cari')
      expect(search.find(`#${id}`).attr('aria-label')).toBe('Cari transaksi')
    }
  })

  it('lets the FinShell header wrap', () => {
    const finShell = src('./components/FinShell.tsx')
    const headerClasses = finShell.match(/<header className="([^"]+)"/)?.[1] ?? ''

    expect(headerClasses.split(/\s+/)).toContain('flex-wrap')
  })

  it('keeps Quick Record at least 44px wide', () => {
    const finShell = src('./components/FinShell.tsx')
    const quickRecord = finShell.match(/<Button[\s\S]*?ariaLabel="Rekod Pantas"[\s\S]*?<\/Button>/)?.[0] ?? ''
    const css = src('./index.css')

    expect(quickRecord).toContain('min-w-11')
    expect(css).toMatch(/\.ui-button\.min-w-11\s*\{\s*min-width:\s*calc\(var\(--spacing\)\s*\*\s*11\);\s*\}/)
  })

  it('stacks budget category rows before restoring current tracks', () => {
    const budget = src('./pages/Budget.tsx')
    const rowClasses = budget.match(/className="mb-1 grid min-w-0 ([^"]+)"/)?.[1] ?? ''
    const classes = rowClasses.split(/\s+/)

    expect(classes).toContain('grid-cols-1')
    expect(classes).toContain('md:grid-cols-[minmax(0,1fr)_auto_7rem]')
  })

  it('names each budget number input while keeping placeholder hints', () => {
    const $ = load(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Budget))))

    for (const category of EXPENSE_CATEGORIES) {
      const input = $(`input[inputmode="decimal"][aria-label="Had ${category.name}"]`)

      expect(input.length).toBe(1)
      expect(input.attr('placeholder')).toBe('had')
    }
  })

  it('uses the line-strong token for shared search border contrast', () => {
    const css = src('./index.css')
    const searchRule = css.match(/\.ui-search\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(searchRule).toContain('border: 1px solid var(--line-strong);')
  })

  it('raises Budget number border contrast only on Had bulan ini inputs', () => {
    const $ = load(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Budget))))
    const input = $('input[inputmode="decimal"][aria-label="Had Pengangkutan"]')
    const classes = (input.attr('class') ?? '').split(/\s+/)

    expect(input.attr('type')).toBe('text')
    expect(classes).toContain('w-28')
    expect(classes).toContain('border-[var(--muted)]')
    expect(src('./components/form-controls.tsx')).toContain('border border-[var(--line)]')
  })
})
