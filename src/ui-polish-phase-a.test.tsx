// @vitest-environment jsdom
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) HTMLElement.prototype.hasPointerCapture = () => false
  if (!HTMLElement.prototype.setPointerCapture) HTMLElement.prototype.setPointerCapture = () => {}
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
})

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

function LocationEcho() {
  const { search } = useLocation()
  return <span data-testid="location">{search}</span>
}

function BackButton() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => navigate(-1)}>Back</button>
}

describe('UI polish phase A', () => {
  it('keeps Money month in the URL and omits the default', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/duit?month=2026-03']}>
        <Money />
        <LocationEcho />
      </MemoryRouter>,
    )

    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe('2026-03')
    await user.click(screen.getByRole('button', { name: 'Bulan seterusnya' }))
    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe('2026-04')
    expect(screen.getByTestId('location').textContent).toBe('?month=2026-04')
  })

  it('follows browser history for the Money month', async () => {
    const user = userEvent.setup()
    const current = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
    render(
      <MemoryRouter initialEntries={['/duit']}>
        <Money />
        <BackButton />
      </MemoryRouter>,
    )

    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe(current)
    await user.click(screen.getByRole('button', { name: 'Bulan seterusnya' }))
    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).not.toBe(current)
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe(current)
  })

  it('falls back to the default scope when the Dashboard query is invalid', () => {
    render(
      <MemoryRouter initialEntries={['/?scope=typo']}>
        <Dashboard />
      </MemoryRouter>,
    )

    expect(screen.getByRole('combobox', { name: 'Skop carta' }).textContent).toContain('Jumlah nilai bersih')
    expect(screen.getByRole('heading', { name: 'Nilai bersih' })).toBeTruthy()
  })

  it('keeps Dashboard range and scope in the URL', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/?range=ALL&scope=investment']}>
        <Dashboard />
        <LocationEcho />
      </MemoryRouter>,
    )

    expect(screen.getByRole('tab', { name: 'ALL' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('combobox', { name: 'Skop carta' }).textContent).toContain('Pelaburan')

    await user.click(screen.getByRole('tab', { name: '1M' }))
    expect(screen.getByTestId('location').textContent).toBe('?range=1M&scope=investment')

    await user.click(screen.getByRole('combobox', { name: 'Skop carta' }))
    await user.click(await screen.findByRole('option', { name: 'Jumlah nilai bersih' }))
    expect(screen.getByTestId('location').textContent).toBe('?range=1M')
  })

  it('links recent transactions to the full Money list', () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Lihat semua' }).getAttribute('href')).toBe('/duit')
  })

  it('uses straight chart lines with square points', () => {
    const dashboard = readFileSync(resolve(process.cwd(), 'src/pages/Dashboard.tsx'), 'utf8')

    expect(dashboard).toContain('type="linear"')
    expect(dashboard).not.toContain('type="monotone"')
    expect(dashboard).toContain('<rect key={index}')
  })

  it('does not join words with separator characters in any page', () => {
    const dir = resolve(process.cwd(), 'src/pages')
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.tsx')) continue
      expect(readFileSync(resolve(dir, file), 'utf8')).not.toContain('·')
    }
  })

  it('marks the active sidebar item without a left border accent', () => {
    expect(readFileSync(resolve(process.cwd(), 'src/components/FinShell.tsx'), 'utf8')).not.toContain(
      'border-l-2 border-[var(--accent)]',
    )
  })
})
