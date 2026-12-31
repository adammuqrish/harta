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

function expectPlainLabel(text: string | RegExp) {
  expect(screen.getByText(text).closest('.ui-badge')).toBeNull()
}

describe('label chips', () => {
  it('Dashboard: review headings and transaction kind are plain labels', () => {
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

    expectPlainLabel('Semua masa')
    expectPlainLabel('Dividen tahunan')
    expectPlainLabel('Keluar')
  })

  it('Accounts: category label is plain and archived state is a chip', () => {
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

    expectPlainLabel('Tunai')
    expectChip('Diarkib')
  })

  it('Money: spending label, savings rate and kind are plain labels', () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't1', date: `${month}-01`, kind: 'income', amount: 100, accountId: null, toAccountId: null, category: null, note: 'Gaji', relief: null },
        ],
      },
    })
    render(<MemoryRouter><Money /></MemoryRouter>)

    expectPlainLabel('Belanja bulan ini')
    const kind = screen.getAllByText('Masuk').find((el) => el.tagName === 'TD')
    expect(kind?.closest('.ui-badge')).toBeNull()
    expectPlainLabel(/100\.0% disimpan/)
  })

  it('Money: keeps a saved transfer label and its destination', () => {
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

    expect(screen.getAllByText('Pindah').some((el) => el.closest('tbody') && el.closest('.ui-badge') === null)).toBe(true)
    expect(screen.getByText(/Akaun A → Akaun B/)).toBeTruthy()
    expect(screen.getByText(/Akaun A → Akaun B/).closest('.ui-badge')).toBeNull()
  })

  it('Plan: profit label is plain', () => {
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

    expectPlainLabel(/Jumlah untung /)
  })

  it('Budget: limit, total and bill-day labels are plain', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        bills: [{ id: 'b1', name: 'Internet', amount: 100, dueDay: 5 }],
      },
    })
    render(<MemoryRouter><Budget /></MemoryRouter>)

    expectPlainLabel('Had bulan ini')
    expectPlainLabel('Jumlah terkumpul')
    expectPlainLabel('hari 5')
  })

  it('Bucket: bucket labels are plain', () => {
    useHarta.setState({ data: EMPTY_DATA })
    render(<MemoryRouter><Bucket /></MemoryRouter>)

    expectPlainLabel('Perbelanjaan')
    expectPlainLabel('Simpanan')
    expectPlainLabel('Pelaburan')
  })
})
