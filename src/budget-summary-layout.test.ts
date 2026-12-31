import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { load } from 'cheerio'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Budget from './pages/Budget'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
}

describe('budget summary layout', () => {
  it('makes the total value larger, spent sentence body text, divider before grid', () => {
    const code = src('./pages/Budget.tsx')

    expect(code).toContain('text-3xl')
    expect(code).toContain('text-[var(--text)]" data-money>Dah belanja')
    expect(code).toContain('<Divider />\n        <div className="mt-3 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">')

    const $ = load(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Budget))))
    expect($('[data-money]').length).toBeGreaterThan(0)
  })
})
