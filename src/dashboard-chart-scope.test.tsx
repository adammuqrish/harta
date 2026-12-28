// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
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

describe('Dashboard chart scope', () => {
  it('starts on net worth and lists every scope option', async () => {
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

    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const select = screen.getByRole('combobox', { name: 'Skop carta' })
    expect(select.textContent).toContain('Jumlah nilai bersih')
    expect(screen.getByRole('heading', { name: 'Nilai bersih' })).toBeTruthy()
    await user.click(select)
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Jumlah nilai bersih',
      'Pelaburan',
      'Simpanan',
      'Dompet',
      'Tunai',
      'Persaraan',
      'BIMB',
      'ASB',
    ])
  })
})
