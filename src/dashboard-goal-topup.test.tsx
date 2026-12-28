// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { EMPTY_DATA } from './data/types'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) HTMLElement.prototype.hasPointerCapture = () => false
  if (!HTMLElement.prototype.setPointerCapture) HTMLElement.prototype.setPointerCapture = () => {}
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
})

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
      balances: [{ accountId: 'a1', month: monthNow, amount: 2000, contribution: 100, withdrawal: 0 }],
      goals: [{ id: 'g1', name: 'Matlamat', target: 10000, targetDate: null }],
    }
    const user = userEvent.setup()
    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: 'Topup untuk Matlamat' }))
    await user.click(screen.getByRole('combobox', { name: 'Pilih akaun' }))
    await user.click(await screen.findByRole('option', { name: /^ASB/ }))
    await user.type(screen.getByLabelText('Jumlah tambah (RM)'), '5000')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(mockDispatch).toHaveBeenCalledTimes(1)
    const action = mockDispatch.mock.calls[0][0]
    expect(action.type).toBe('setBalance')
    expect(action.accountId).toBe('a1')
    expect(action.month).toBe(monthNow)
    expect(action.amount).toBeCloseTo(2050, 2)
    expect(action.contribution).toBeCloseTo(150, 2)
    expect(action.withdrawal).toBe(0)
  })
})
