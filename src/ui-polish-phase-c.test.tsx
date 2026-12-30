import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(resolve(process.cwd(), 'src', path), 'utf8')
}

describe('UI polish phase C', () => {
  it('balances headings and shares one ease-out token', () => {
    const css = src('index.css')

    expect(css).toContain('text-wrap: balance;')
    expect(css).toContain('--ease-out: cubic-bezier(0.16, 1, 0.3, 1);')
    expect(css).toContain('transition: filter 160ms var(--ease-out)')
  })

  it('keeps concentric corners for nested rounded panels', () => {
    expect(src('index.css')).toContain('--radius-select: 8px')
    expect(src('components/form-controls.tsx')).toContain('rounded-[var(--radius-select)]')
    expect(src('pages/Dashboard.tsx')).not.toContain('rounded-[18px] bg-[var(--panel-raised)] p-3')
    expect(src('pages/Dashboard.tsx')).toContain('border-t border-[var(--line)] pt-4 first:border-t-0 first:pt-0')
  })

  it('separates card surfaces with soft shadows instead of borders', () => {
    const css = src('index.css')
    const card = src('components/ui.tsx')

    expect(card).toContain('ui-card bg-[var(--panel)] p-4')
    expect(card).not.toContain('border border-[var(--line)]')
    expect(css).toContain('box-shadow: var(--shadow-card);')
  })
})
