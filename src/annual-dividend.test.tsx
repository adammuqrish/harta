// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

describe('annual dividend review', () => {
  it('shows two sections and keeps annual accounts out of the all-time total', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'saving', archivedAt: null },
          { id: 'kwsp', name: 'KWSP Syariah', category: 'retirement', liquid: false, zakat: true, archivedAt: null },
          { id: 'ria', name: 'RIA ASNB', category: 'fund', liquid: false, zakat: false, bucket: 'investment', performance: true, archivedAt: null },
          { id: 'versa', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true, bucket: 'saving', performance: true, archivedAt: null },
        ],
        balances: [
          { accountId: 'asb', month: '2025-12', amount: 1000 },
          { accountId: 'asb', month: '2026-12', amount: 1200, contribution: 100 },
          { accountId: 'kwsp', month: '2025-12', amount: 2000 },
          { accountId: 'kwsp', month: '2026-12', amount: 2100 },
          { accountId: 'ria', month: '2026-11', amount: 300 },
          { accountId: 'ria', month: '2026-12', amount: 310 },
          { accountId: 'versa', month: '2026-11', amount: 500 },
          { accountId: 'versa', month: '2026-12', amount: 450 },
        ],
      },
    })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const allTime = screen.getByRole('heading', { name: 'Semua masa' }).closest('section') as HTMLElement
    const annual = screen.getByRole('heading', { name: 'Dividen tahunan' }).closest('section') as HTMLElement
    expect(within(allTime).getByText('RIA ASNB')).toBeTruthy()
    expect(within(allTime).getByText('Versa Cash-i')).toBeTruthy()
    expect(within(annual).getByText('ASB')).toBeTruthy()
    expect(within(annual).getByText('KWSP Syariah')).toBeTruthy()
    expect(annual.textContent).toContain('Masuk tahun ini')
    expect(annual.textContent).toContain('Keluar tahun ini')
    expect(annual.textContent).toContain('Untung tahun ini')
    expect(annual.textContent).toContain('RM 100.00')
    expect(annual.textContent).not.toContain('Isi baki Disember 2025 untuk kiraan tahunan')

    const note = screen.getByText('Nilai Pelaburan').closest('.ui-card')
    expect(note?.textContent).toContain('ROI −5.0%')
    expect(note?.textContent).toContain('Untung −RM 40.00')
    expect(note?.textContent).not.toContain('·')
    expect(note?.textContent).not.toContain('RM 200.00')
  })

  it('shows a hint and dashes when the December baseline is missing', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'saving', archivedAt: null },
          { id: 'kwsp', name: 'KWSP Syariah', category: 'retirement', liquid: false, zakat: true, archivedAt: null },
          { id: 'ria', name: 'RIA ASNB', category: 'fund', liquid: false, zakat: false, bucket: 'investment', performance: true, archivedAt: null },
        ],
        balances: [
          { accountId: 'asb', month: '2026-11', amount: 1000 },
          { accountId: 'asb', month: '2026-12', amount: 1200, contribution: 100 },
          { accountId: 'kwsp', month: '2026-11', amount: 2000 },
          { accountId: 'kwsp', month: '2026-12', amount: 2000 },
          { accountId: 'ria', month: '2026-11', amount: 300 },
          { accountId: 'ria', month: '2026-12', amount: 295.5 },
        ],
      },
    })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const annual = screen.getByRole('heading', { name: 'Dividen tahunan' }).closest('section') as HTMLElement
    expect(annual.textContent).toContain('Isi baki Disember 2025 untuk kiraan tahunan')
    expect(within(annual).getByRole('link', { name: /Isi baki Disember 2025 untuk kiraan tahunan/ }).getAttribute('href')).toBe('/update?month=2025-12')
    expect(within(annual).getAllByText('-')).toHaveLength(3)
    expect(annual.textContent).not.toContain('RM 3,000.00')
    expect(annual.textContent).not.toContain('RM 1,000.36')

    const note = screen.getByText('Nilai Pelaburan').closest('.ui-card')
    expect(note?.textContent).toContain('ROI −1.5%')
    expect(note?.textContent).toContain('Untung −RM 4.50')
    expect(note?.textContent).not.toContain('·')
  })
})
