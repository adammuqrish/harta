// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import Budget from './pages/Budget'
import Products from './pages/Products'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'
import { monthOf } from './lib/months'
import { PLATFORMS } from './data/products'

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

const month = monthOf(new Date())

function seed() {
  useHarta.setState({
    data: {
      ...EMPTY_DATA,
      transactions: [
        { id: 't1', date: `${month}-10`, kind: 'expense', amount: 12, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi lemak', relief: null },
        { id: 't2', date: `${month}-11`, kind: 'income', amount: 100, accountId: null, toAccountId: null, category: null, note: 'Gaji', relief: null },
        { id: 't3', date: `${month}-12`, kind: 'transfer', amount: 20, accountId: null, toAccountId: null, category: null, note: 'Pindah modal', relief: null },
      ],
    },
  })
}

function Harness({ children }: { children: React.ReactNode }) {
  const { search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <span data-testid="search">{search}</span>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
      {children}
    </>
  )
}

function renderAt(entry: string, page: React.ReactNode) {
  return render(<MemoryRouter initialEntries={[entry]}><Harness>{page}</Harness></MemoryRouter>)
}

function searchText(): string {
  return screen.getByTestId('search').textContent ?? ''
}

describe('URL filter state', () => {
  it('Dashboard reads q on load, writes on change, and restores on Back', async () => {
    seed()
    const user = userEvent.setup()
    const { unmount } = renderAt('/?q=Gaji', <Dashboard />)

    expect((screen.getByLabelText('Cari transaksi') as HTMLInputElement).value).toBe('Gaji')
    expect(screen.getByText('Gaji')).toBeTruthy()
    expect(screen.queryByText('Nasi lemak')).toBeNull()

    await user.clear(screen.getByLabelText('Cari transaksi'))
    await user.type(screen.getByLabelText('Cari transaksi'), 'Nasi')
    expect(searchText()).toContain('q=Nasi')
    expect(screen.getByText('Nasi lemak')).toBeTruthy()
    expect(screen.queryByText('Gaji')).toBeNull()

    // discrete filters push a history entry, while typing replaces the current one
    await user.click(screen.getByRole('tab', { name: '1M' }))
    expect(searchText()).toBe('?q=Nasi&range=1M')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(searchText()).toBe('?q=Nasi')

    const url = searchText()
    unmount()
    renderAt(url, <Dashboard />)
    expect((screen.getByLabelText('Cari transaksi') as HTMLInputElement).value).toBe('Nasi')
  })

  it('Dashboard keeps range and scope intact while search changes', async () => {
    seed()
    const user = userEvent.setup()
    renderAt('/?range=1M&scope=saving&q=Gaji', <Dashboard />)

    await user.type(screen.getByLabelText('Cari transaksi'), 'X')
    expect(searchText()).toContain('range=1M')
    expect(searchText()).toContain('scope=saving')
    expect(searchText()).toContain('q=GajiX')
  })

  it('Money reads q and kind on load, writes on change, keeps month, and restores on Back', async () => {
    seed()
    const user = userEvent.setup()
    const { unmount } = renderAt(`/duit?month=${month}&q=Nasi&kind=expense`, <Money />)

    expect((screen.getByLabelText('Cari transaksi') as HTMLInputElement).value).toBe('Nasi')
    expect(screen.getByRole('tab', { name: 'Keluar' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('Nasi lemak')).toBeTruthy()
    expect(screen.queryByText('Gaji')).toBeNull()

    await user.click(screen.getByRole('tab', { name: 'Masuk' }))
    expect(searchText()).toContain('month=')
    expect(searchText()).toContain('kind=income')
    expect(screen.getByText('Tiada transaksi yang sepadan.')).toBeTruthy()

    await user.clear(screen.getByLabelText('Cari transaksi'))
    expect(searchText()).not.toContain('q=')
    expect(screen.getByText('Gaji')).toBeTruthy()
    expect(screen.queryByText('Nasi lemak')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(searchText()).toContain('q=Nasi')
    expect(searchText()).toContain('kind=expense')

    unmount()
    renderAt(`/duit?month=${month}&q=Nasi&kind=income`, <Money />)
    expect((screen.getByLabelText('Cari transaksi') as HTMLInputElement).value).toBe('Nasi')
    expect(screen.getByRole('tab', { name: 'Masuk' }).getAttribute('aria-selected')).toBe('true')
  })

  it('Money omits default q and kind from the address', async () => {
    seed()
    const user = userEvent.setup()
    renderAt('/duit', <Money />)

    expect(screen.getByRole('tab', { name: 'Semua' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getAllByText('Nasi lemak').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('tab', { name: 'Pindah' }))
    expect(searchText()).toContain('kind=transfer')
    await user.click(screen.getByRole('tab', { name: 'Semua' }))
    expect(searchText()).toBe('')
  })

  it('Budget reads month on load, writes on change, and restores on Back', async () => {
    const user = userEvent.setup()
    const { unmount } = renderAt('/bajet?month=2025-11', <Budget />)

    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe('2025-11')

    await user.click(screen.getByRole('button', { name: 'Bulan seterusnya' }))
    expect(searchText()).toBe('?month=2025-12')
    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe('2025-12')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(searchText()).toBe('?month=2025-11')

    const url = searchText()
    unmount()
    renderAt(url, <Budget />)
    expect((screen.getByLabelText('Bulan') as HTMLInputElement).value).toBe('2025-11')
  })

  it('Products reads platform on load, writes on change, and restores on Back', async () => {
    const user = userEvent.setup()
    const second = PLATFORMS[1]
    const { unmount } = renderAt(`/produk?platform=${second}`, <Products />)

    expect(screen.getByRole('tab', { name: second }).getAttribute('aria-selected')).toBe('true')

    await user.click(screen.getByRole('tab', { name: PLATFORMS[0] }))
    expect(searchText()).toBe('')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(searchText()).toBe(`?platform=${second}`)

    const url = searchText()
    unmount()
    renderAt(url, <Products />)
    expect(screen.getByRole('tab', { name: second }).getAttribute('aria-selected')).toBe('true')
  })
})
