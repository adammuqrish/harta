// @vitest-environment jsdom
import { StrictMode, type ReactNode } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import QuickRecord from './components/QuickRecord'
import Accounts from './pages/Accounts'
import Budget from './pages/Budget'
import Bucket from './pages/Bucket'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import Plan from './pages/Plan'
import Products from './pages/Products'
import Update from './pages/Update'
import { EMPTY_DATA } from './data/types'
import { dateOf, monthOf } from './lib/months'
import { useHarta } from './data/store'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) HTMLElement.prototype.hasPointerCapture = () => false
  if (!HTMLElement.prototype.setPointerCapture) HTMLElement.prototype.setPointerCapture = () => {}
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  useHarta.setState({ data: EMPTY_DATA })
})

function renderPage(children: ReactNode) {
  return render(<MemoryRouter>{children}</MemoryRouter>)
}

describe('rendered UI audit fixes', () => {
  it('supports reverse keyboard navigation with Shift+Tab', async () => {
    const user = userEvent.setup()
    renderPage(
      <>
        <button type="button">First</button>
        <button type="button">Second</button>
        <button type="button">Third</button>
      </>,
    )

    await user.tab()
    await user.tab()
    await user.tab({ shift: true })
    expect(document.activeElement?.textContent).toBe('First')
  })

  it('disables Quick Record saving until an amount is valid', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
    const user = userEvent.setup()
    render(<QuickRecord open onClose={() => {}} />)
    const save = screen.getByRole('button', { name: /Simpan/ }) as HTMLButtonElement

    expect(save.disabled).toBe(true)
    await user.type(screen.getByLabelText('Jumlah (RM)'), '1250')
    expect(save.disabled).toBe(false)
  })

  it('requires an active account for Quick Record Investment', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [{ id: 'account-1', name: 'Akaun', category: 'cash', liquid: true, zakat: true, archivedAt: null }],
      },
    })
    const user = userEvent.setup()
    render(<QuickRecord open onClose={() => {}} />)
    const save = screen.getByRole('button', { name: /Simpan/ }) as HTMLButtonElement

    await user.click(screen.getByRole('tab', { name: 'Pelaburan' }))
    expect(save.textContent).not.toContain('RM 0.00')
    await user.type(screen.getByLabelText('Jumlah (RM)'), '1250')
    expect(save.disabled).toBe(true)
    expect(save.textContent).toContain('RM 12.50')
    await user.click(screen.getByRole('combobox', { name: 'Akaun' }))
    await user.click(await screen.findByRole('option', { name: 'Akaun' }))
    expect(save.disabled).toBe(false)
  })

  it('stops Quick Record saving when the selected account is no longer active', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [{ id: 'account-1', name: 'Akaun', category: 'cash', liquid: true, zakat: true, archivedAt: null }],
      },
    })
    const user = userEvent.setup()
    render(<QuickRecord open onClose={() => {}} />)
    const save = screen.getByRole('button', { name: /Simpan/ }) as HTMLButtonElement

    await user.click(screen.getByRole('tab', { name: 'Pelaburan' }))
    await user.type(screen.getByLabelText('Jumlah (RM)'), '1250')
    await user.click(screen.getByRole('combobox', { name: 'Akaun' }))
    await user.click(await screen.findByRole('option', { name: 'Akaun' }))
    expect(save.disabled).toBe(false)
    useHarta.setState((state) => ({
      data: { ...state.data, accounts: state.data.accounts.map((a) => ({ ...a, archivedAt: '2026-12-08' })) },
    }))

    await waitFor(() => expect(save.disabled).toBe(true))
  })

  it('heads the app-level loading screen', () => {
    useHarta.setState({ status: 'loading', reload: async () => {} })
    renderPage(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Memuatkan data...' })).toBeTruthy()
  })

  it('heads the app-level error screen', () => {
    useHarta.setState({ status: 'error', reload: async () => {} })
    renderPage(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Tak dapat sambung ke penyimpanan data.' })).toBeTruthy()
  })

  it('disables saving an expense when its required date is empty', async () => {
    const user = userEvent.setup()
    renderPage(<Money />)

    await user.click(screen.getByRole('button', { name: 'Tambah' }))
    await user.type(screen.getByLabelText('Jumlah (RM)'), '5')
    const save = screen.getByRole('button', { name: 'Simpan' }) as HTMLButtonElement
    expect(save.disabled).toBe(false)
    await user.clear(screen.getByLabelText('Tarikh'))

    expect(save.disabled).toBe(true)
  })

  it('names the monthly expense picker', () => {
    renderPage(<Money />)

    expect(screen.getByLabelText('Bulan')).toBeTruthy()
  })

  it('edits an existing Money record without adding a duplicate row', async () => {
    const date = dateOf(new Date())
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ rev: 1 }) })))
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't-edit', date, kind: 'expense', amount: 12.5, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi', relief: null },
        ],
      },
    })
    const user = userEvent.setup()
    renderPage(<Money />)

    await user.click(screen.getByRole('button', { name: 'Ubah Nasi' }))
    const amount = screen.getByLabelText('Jumlah (RM)') as HTMLInputElement
    expect(amount.value).toBe('12.50')
    await user.clear(amount)
    await user.type(amount, '2500')
    await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }))

    const rows = document.querySelectorAll('tbody tr')
    expect(rows).toHaveLength(1)
    expect(within(rows[0] as HTMLElement).getByText('−RM 25.00')).toBeTruthy()
    const transactions = useHarta.getState().data.transactions
    expect(transactions).toHaveLength(1)
    expect(transactions[0].id).toBe('t-edit')
    expect(transactions[0].amount).toBe(25)
    expect(transactions[0].note).toBe('Nasi')
    expect(transactions[0].category).toBe('makan')
    expect(transactions[0].date).toBe(date)
    expect(transactions[0].accountId).toBeNull()
    expect(transactions[0].relief).toBeNull()
  })

  it('starts a new record after cancelling an edit', async () => {
    const date = dateOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't-edit', date, kind: 'expense', amount: 12.5, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi', relief: null },
        ],
      },
    })
    const user = userEvent.setup()
    renderPage(<Money />)

    await user.click(screen.getByRole('button', { name: 'Ubah Nasi' }))
    expect(screen.getByText('Ubah rekod')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Tutup' }))
    await user.click(screen.getByRole('button', { name: 'Tambah' }))

    expect(screen.getByText('Rekod baru')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeTruthy()
    expect((screen.getByLabelText('Jumlah (RM)') as HTMLInputElement).value).toBe('')
  })

  it('does not offer editing for bill or transfer transactions', () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: `bill-b1-${month}`, date: `${month}-05`, kind: 'expense', amount: 120, accountId: null, toAccountId: null, category: 'bil', note: 'Internet', relief: null },
          { id: 't-transfer', date: `${month}-06`, kind: 'transfer', amount: 50, accountId: null, toAccountId: null, category: null, note: 'Pindah', relief: null },
        ],
      },
    })
    renderPage(<Money />)

    expect(document.querySelectorAll('tbody tr')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /^Ubah/ })).toBeNull()
  })

  it('disables adding a bill until its name, amount, and day are valid', async () => {
    const user = userEvent.setup()
    renderPage(<Budget />)

    await user.click(screen.getByRole('button', { name: 'Bil' }))
    const save = screen.getByRole('button', { name: 'Simpan bil' }) as HTMLButtonElement
    await user.type(screen.getByLabelText('Nama bil'), 'Internet')

    expect(save.disabled).toBe(true)
    await user.type(screen.getByLabelText('Jumlah (RM)'), '12000')
    await user.clear(screen.getByLabelText('Hari bayar'))
    await user.type(screen.getByLabelText('Hari bayar'), '19')
    expect(save.disabled).toBe(false)
  })

  it('names the monthly budget picker', () => {
    renderPage(<Budget />)

    expect(screen.getByLabelText('Bulan')).toBeTruthy()
  })

  it('names the monthly balance picker', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        accounts: [
          { id: 'account-1', name: 'Akaun', category: 'cash', liquid: true, zakat: true, archivedAt: null },
        ],
      },
    })
    renderPage(<Update />)

    expect(screen.getByLabelText('Bulan')).toBeTruthy()
  })

  it('gives Dashboard one top-level heading', () => {
    renderPage(<Dashboard />)

    expect(screen.getAllByRole('heading', { level: 1, name: 'Dashboard' })).toHaveLength(1)
  })

  it('keeps an Update heading when no accounts exist', () => {
    renderPage(<Update />)

    expect(screen.getByRole('heading', { level: 1, name: 'Kemas kini baki' })).toBeTruthy()
  })

  it('keeps a Plan heading when no balance month exists', () => {
    renderPage(<Plan />)

    expect(screen.getByRole('heading', { level: 1, name: 'Rancang' })).toBeTruthy()
  })

  it('lets an open Dashboard goal panel close without saving', async () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        goals: [{ id: 'goal-1', name: 'Matlamat', target: 1000, targetDate: null }],
      },
    })
    const user = userEvent.setup()
    renderPage(<Dashboard />)

    await user.click(screen.getByRole('button', { name: /Topup/ }))
    expect(screen.getByRole('button', { name: /Topup/ }).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByLabelText('Jumlah tambah (RM)')).toBeTruthy()
    expect(screen.getByLabelText('Pilih akaun')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Topup/ }))

    expect(screen.queryByLabelText('Jumlah tambah (RM)')).toBeNull()
  })

  it('gives Dashboard range buttons a full 44px width', () => {
    renderPage(<Dashboard />)

    expect(screen.getByRole('tab', { name: '1M' }).className.split(/\s+/)).toContain('min-w-11')
  })

  it('keeps shared account navigation and disclosure targets at least 44px', () => {
    renderPage(<Accounts />)

    expect(screen.getByRole('link', { name: 'Produk' }).className.split(/\s+/)).toContain('min-h-11')
    expect((screen.getByText('Buka: cara tahu nombor yang betul').closest('summary')?.className ?? '').split(/\s+/)).toContain('min-h-11')
  })

  it('connects each pot target to a visible label', () => {
    useHarta.setState({ data: { ...EMPTY_DATA, pots: [{ id: 'pot-1', name: 'Kecemasan', target: 0, order: 0 }] } })
    renderPage(<Bucket />)

    const input = screen.getByLabelText('Sasaran Kecemasan') as HTMLInputElement
    expect(document.querySelector(`label[for="${input.id}"]`)).toBeTruthy()
  })

  it('shows a loading state while product prices load', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    renderPage(<Products />)

    expect(screen.getByText('Memuatkan harga...')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Ambil harga' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows an empty state when no product prices are available', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })))
    renderPage(<Products />)

    expect(await screen.findByText('Belum ada harga. Tekan Ambil harga.')).toBeTruthy()
  })

  it('shows an error state when product prices cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })))
    renderPage(<Products />)

    expect(await screen.findByText('Harga tak dapat dimuat. Tekan Ambil harga untuk cuba lagi.')).toBeTruthy()
  })

  it('clears an earlier error after a later successful read', async () => {
    let calls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls += 1
        if (calls === 1) return { ok: false }
        return { ok: true, json: async () => [] }
      }),
    )
    render(
      <StrictMode>
        <MemoryRouter>
          <Products />
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findByText('Belum ada harga. Tekan Ambil harga.')).toBeTruthy()
    expect(screen.queryByText('Harga tak dapat dimuat. Tekan Ambil harga untuk cuba lagi.')).toBeNull()
  })

  it('shows loading instead of empty while refreshing after an error', async () => {
    let releaseRefresh!: () => void
    const pendingRefresh = new Promise<{ ok: boolean; json: () => Promise<{ prices: never[] }> }>((resolve) => {
      releaseRefresh = () => resolve({ ok: true, json: async () => ({ prices: [] }) })
    })
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/funds/refresh')) return pendingRefresh
      return { ok: false }
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderPage(<Products />)

    expect(await screen.findByText('Harga tak dapat dimuat. Tekan Ambil harga untuk cuba lagi.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Ambil harga' }))
    expect(await screen.findByText('Memuatkan harga...')).toBeTruthy()
    expect(screen.queryByText('Belum ada harga. Tekan Ambil harga.')).toBeNull()
    expect(screen.queryByText('Harga tak dapat dimuat. Tekan Ambil harga untuk cuba lagi.')).toBeNull()
    releaseRefresh()
    expect(await screen.findByText('Belum ada harga. Tekan Ambil harga.')).toBeTruthy()
  })
})

