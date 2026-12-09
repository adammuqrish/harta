// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { EMPTY_DATA } from './data/types'

const monthNow = (() => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
})()

let mockData: any = { ...EMPTY_DATA }
let mockDispatch = vi.fn()

vi.mock('./data/store', () => ({
  useHarta: () => ({ data: mockData, dispatch: mockDispatch }),
}))

import Dashboard from './pages/Dashboard'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Dashboard goal topup', () => {
  it('adds the typed amount to the existing balance and contribution', async () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'a1', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null },
      ],
      balances: [{ accountId: 'a1', month: monthNow, amount: 1803.29, contribution: 49.93, withdrawal: 0 }],
      goals: [{ id: 'g1', name: 'Matlamat', target: 10000, targetDate: null }],
    }
    const user = userEvent.setup()
    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: 'Topup' }))
    await user.selectOptions(screen.getByLabelText('Pilih akaun'), 'a1')
    await user.type(screen.getByLabelText('Jumlah tambah (RM)'), '50')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(mockDispatch).toHaveBeenCalledTimes(1)
    const action = mockDispatch.mock.calls[0][0]
    expect(action.type).toBe('setBalance')
    expect(action.accountId).toBe('a1')
    expect(action.month).toBe(monthNow)
    expect(action.amount).toBeCloseTo(1853.29, 2)
    expect(action.contribution).toBeCloseTo(99.93, 2)
    expect(action.withdrawal).toBe(0)
  })
})
