// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Accounts from './pages/Accounts'
import Budget from './pages/Budget'
import Bucket from './pages/Bucket'
import Dashboard from './pages/Dashboard'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('unslop UI fixes', () => {
  it('uses plain quiet section headings instead of accent-bar tracked capitals', () => {
    const accounts = src('./pages/Accounts.tsx')
    const settings = src('./pages/Settings.tsx')
    const css = src('./index.css')

    expect(accounts).toContain('<h3 className="mb-3 text-sm font-semibold text-[var(--muted)]">Butiran asas</h3>')
    expect(accounts).toContain('<h3 className="mb-3 text-sm font-semibold text-[var(--muted)]">Perlakuan</h3>')
    expect(settings).toContain('<h2 className="text-sm font-semibold text-[var(--muted)]">Harga emas</h2>')
    expect(settings).not.toContain('rule-sm')
    expect(css).not.toContain('.rule-sm')
    expect(src('./pages/Plan.tsx')).not.toContain('SectionLabel')
  })

  it('keeps account form section names as headings', async () => {
    const user = userEvent.setup()
    useHarta.setState({ data: EMPTY_DATA })
    render(<MemoryRouter><Accounts /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: 'Tambah' }))
    expect(screen.getByRole('heading', { name: 'Butiran asas' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Perlakuan' })).toBeTruthy()
  })

  it('keeps long account names and balances on one aligned row', () => {
    expect(src('./index.css')).toMatch(/\.account-row-button\s*\{[^}]*flex-wrap:\s*nowrap;/)
    expect(src('./index.css')).toMatch(/\.account-row-button\s*\{[^}]*text-align:\s*left;/)
    expect(src('./pages/Accounts.tsx')).toContain('min-w-0 flex-1 break-words text-base')
    expect(src('./pages/Accounts.tsx')).toContain('shrink-0 whitespace-nowrap text-right tabular-nums text-base')
  })

  it('wraps long table text without pushing the page sideways', () => {
    const css = src('./index.css')
    expect(css).toContain('table.w-full th.truncate')
    expect(css).toContain('overflow-wrap: anywhere;')
    expect(css).toContain('scrollbar-width: thin;')
    expect(css).toContain('scrollbar-gutter: stable;')
  })

  it('shows a quiet empty budget total', () => {
    const { container } = render(<MemoryRouter><Budget /></MemoryRouter>)
    expect(screen.getByText('Belum ada had').className).toContain('text-sm')
    expect(container.querySelector('.text-3xl')).toBeNull()
  })

  it('does not repeat the same budget note twice on the Dashboard KPI', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>)
    expect(screen.getAllByText('Belum ada bajet')).toHaveLength(1)
  })

  it('shortens the bucket target label while keeping its accessible name', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        pots: [{ id: 'p1', name: 'Kecemasan', target: 10000, order: 0 }],
      },
    })
    render(<MemoryRouter><Bucket /></MemoryRouter>)
    expect(screen.getByRole('textbox', { name: 'Sasaran Kecemasan' })).toBeTruthy()
    expect(screen.getByText('Sasaran', { selector: 'label' }).textContent).toBe('Sasaran')
  })
})
