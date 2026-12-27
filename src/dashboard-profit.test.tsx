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

describe('Dashboard profit percentages', () => {
  it('shows the total percent in the note and a per-account percent in the review card', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'inv', name: 'RIA ASNB', category: 'fund', liquid: false, zakat: false, bucket: 'investment', performance: false, archivedAt: null },
          { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'saving', performance: true, archivedAt: null },
        ],
        balances: [
          { accountId: 'inv', month: '2026-11', amount: 1000 },
          { accountId: 'inv', month: '2026-12', amount: 1150, contribution: 100 },
          { accountId: 'asb', month: '2026-11', amount: 2000 },
          { accountId: 'asb', month: '2026-12', amount: 2050 },
        ],
      },
    })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )
    const card = screen.getByText('Nilai Pelaburan').closest('.ui-card')
    expect(card?.textContent).toContain('ROI 5.0%')
    expect(card?.textContent).toContain('Untung RM 50.00')
    expect(card?.textContent).not.toContain('·')

    const review = screen.getByText('Semakan untung').closest('.ui-card') as HTMLElement
    expect(review.textContent).toContain('Semua masa')
    expect(review.textContent).toContain('Kumulatif sejak baki pertama direkodkan')
    const rows = within(review).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('Untung RM 50.00 (5.0%)')
    expect(rows[1].textContent).toContain('Untung tahun ini -')
    expect(review.textContent).toContain('Masuk tahun ini')
    expect(review.textContent).toContain('Keluar tahun ini')
    expect(review.textContent).toContain('Isi baki Disember 2025 untuk kiraan tahunan')
  })
})
