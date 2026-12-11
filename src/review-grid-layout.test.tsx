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

describe('review card layout', () => {
  it('renders a five-label header and a Jumlah total row', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'inv', name: 'RIA ASNB', category: 'fund', liquid: false, zakat: false, bucket: 'investment', performance: true, archivedAt: null },
        ],
        balances: [
          { accountId: 'inv', month: '2026-11', amount: 1000 },
          { accountId: 'inv', month: '2026-12', amount: 1100, contribution: 50 },
        ],
      },
    })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const review = screen.getByText('Semakan untung').closest('.ui-card') as HTMLElement
    expect(within(review).getByText('Semua masa')).toBeTruthy()
    const header = within(review).getByText('Akaun').parentElement as HTMLElement
    for (const label of ['Akaun', 'Baki', 'Masuk', 'Keluar', 'Untung']) {
      expect(within(header).getByText(label)).toBeTruthy()
    }
    expect(within(review).getByText('Jumlah')).toBeTruthy()
  })
})
