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

describe('Dashboard chart scope', () => {
  it('starts on net worth and lists every scope option', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'bimb', name: 'BIMB', category: 'cash', liquid: true, zakat: true, archivedAt: null },
          { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'investment', archivedAt: null },
        ],
        balances: [
          { accountId: 'bimb', month: '2026-10', amount: 500 },
          { accountId: 'bimb', month: '2026-11', amount: 600 },
          { accountId: 'asb', month: '2026-10', amount: 1000 },
          { accountId: 'asb', month: '2026-11', amount: 1100 },
        ],
      },
    })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const select = screen.getByRole('combobox', { name: 'Skop carta' }) as HTMLSelectElement
    expect(select.value).toBe('net')
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Jumlah nilai bersih',
      'Pelaburan',
      'Simpanan',
      'Dompet',
      'Tunai',
      'Persaraan',
      'BIMB',
      'ASB',
    ])
    expect(screen.getByRole('heading', { name: 'Nilai bersih' })).toBeTruthy()
  })
})
