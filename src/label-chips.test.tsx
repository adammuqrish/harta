// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Accounts from './pages/Accounts'
import Bucket from './pages/Bucket'
import Budget from './pages/Budget'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import Plan from './pages/Plan'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'
import { monthOf } from './lib/months'

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

function expectChip(text: string | RegExp) {
  expect(screen.getByText(text).closest('.ui-badge')).not.toBeNull()
}

describe('label chips', () => {
  it('Dashboard: review headings and transaction kind are chips', () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't1', date: `${month}-01`, kind: 'expense', amount: 10, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi', relief: null },
        ],
      },
    })
    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    expectChip('Semua masa')
    expectChip('Dividen tahunan')
    expectChip('Keluar')
  })

  it('Accounts: category label and archived label are chips', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'a1', name: 'Versa', category: 'cash', liquid: true, zakat: true, archivedAt: null },
          { id: 'a2', name: 'Lama', category: 'fund', liquid: false, zakat: true, archivedAt: '2026-01' },
        ],
      },
    })
    render(<MemoryRouter><Accounts /></MemoryRouter>)

    expectChip('Tunai')
    expectChip('Diarkib')
  })

  it('Money: spending label is a chip', () => {
    useHarta.setState({ data: EMPTY_DATA })
    render(<MemoryRouter><Money /></MemoryRouter>)

    expectChip('Belanja bulan ini')
  })

  it('Money: keeps a saved transfer chip and its destination', () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'a', name: 'Akaun A', category: 'cash', liquid: true, zakat: true, archivedAt: null },
          { id: 'b', name: 'Akaun B', category: 'cash', liquid: true, zakat: true, archivedAt: null },
        ],
        transactions: [
          { id: 't1', date: `${month}-05`, kind: 'transfer', amount: 50, accountId: 'a', toAccountId: 'b', category: null, note: 'Pindah modal', relief: null },
        ],
      },
    })
    render(<MemoryRouter><Money /></MemoryRouter>)

    expectChip('Pindah')
    expect(screen.getByText(/Akaun A → Akaun B/)).toBeTruthy()
  })

  it('Plan: profit label is a chip', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'inv', name: 'ASB', category: 'fund', liquid: false, zakat: true, bucket: 'saving', performance: true, archivedAt: null },
        ],
        balances: [
          { accountId: 'inv', month: '2026-11', amount: 1000 },
          { accountId: 'inv', month: '2026-12', amount: 1100, contribution: 50 },
        ],
      },
    })
    render(<MemoryRouter><Plan /></MemoryRouter>)

    expectChip(/Jumlah untung /)
  })

  it('Budget: limit, total and bill-day labels are chips', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        bills: [{ id: 'b1', name: 'Internet', amount: 100, dueDay: 5 }],
      },
    })
    render(<MemoryRouter><Budget /></MemoryRouter>)

    expectChip('Had bulan ini')
    expectChip('Jumlah terkumpul')
    expectChip('hari 5')
  })

  it('Bucket: bucket labels are chips', () => {
    useHarta.setState({ data: EMPTY_DATA })
    render(<MemoryRouter><Bucket /></MemoryRouter>)

    expectChip('Perbelanjaan')
    expectChip('Simpanan')
    expectChip('Pelaburan')
  })
})
