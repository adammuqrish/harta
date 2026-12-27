// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Toaster, toast } from 'sonner'
import Dashboard from './pages/Dashboard'
import Money from './pages/Money'
import QuickRecord from './components/QuickRecord'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'
import { monthOf } from './lib/months'

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value() {} })
})

afterEach(() => {
  toast.dismiss()
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

function renderPage(children: React.ReactNode) {
  return render(
    <MemoryRouter>
      {children}
      <Toaster theme="dark" />
    </MemoryRouter>,
  )
}

describe('UI polish phase B', () => {
  it('animates a deleted Money row before removing it and keeps undo', async () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't-nasi', date: `${month}-05`, kind: 'expense', amount: 12, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi', relief: null },
          { id: `bill-b1-${month}`, date: `${month}-06`, kind: 'expense', amount: 120, accountId: null, toAccountId: null, category: 'bil', note: 'Internet', relief: null },
        ],
      },
    })
    const user = userEvent.setup()
    renderPage(<Money />)

    fireEvent.click(screen.getByRole('button', { name: 'Buang Nasi' }))
    expect(screen.getByText('Nasi').closest('tr')?.className).toContain('money-row-removing')

    expect(await screen.findByText('Rekod dibuang')).toBeTruthy()
    await waitFor(() => expect(document.querySelectorAll('tbody tr')).toHaveLength(1))
    expect(screen.queryByRole('button', { name: 'Buang Nasi' })).toBeNull()
    expect(screen.getByText('Internet')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Buang Internet' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Batal' }))
    await waitFor(() => expect(document.querySelectorAll('tbody tr')).toHaveLength(2))
  })

  it('shows a saved state inside the Money save button before closing', async () => {
    const user = userEvent.setup()
    renderPage(<Money />)

    await user.click(screen.getByRole('button', { name: 'Tambah' }))
    await user.type(screen.getByLabelText('Jumlah (RM)'), '1,234.50')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(await screen.findByRole('button', { name: /Disimpan/ })).toBeTruthy()
    expect(useHarta.getState().data.transactions[0].amount).toBe(1234.5)
    await waitFor(() => expect(screen.queryByText('Rekod baru')).toBeNull(), { timeout: 2000 })
  })

  it('shows validation after blur and shakes the invalid field on an attempted submit', async () => {
    const user = userEvent.setup()
    renderPage(<Money />)

    await user.click(screen.getByRole('button', { name: 'Tambah' }))
    const amount = screen.getByLabelText('Jumlah (RM)')
    await user.click(amount)
    await user.tab()

    expect(screen.getByRole('alert').textContent).toBe('Masukkan jumlah yang betul')
    await user.click(amount)
    await user.keyboard('{Enter}')
    expect(amount.className).toContain('harta-shake')
  })

  it('shows Quick Record validation after blur and shakes on attempted submit', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
    const user = userEvent.setup()
    render(<QuickRecord open onClose={() => {}} />)

    const amount = screen.getByLabelText('Jumlah (RM)')
    await user.click(amount)
    await user.tab()
    expect(screen.getByRole('alert').textContent).toBe('Masukkan jumlah yang betul')

    await user.click(amount)
    await user.keyboard('{Enter}')
    expect(amount.className).toContain('harta-shake')
  })

  it('slides the Dashboard range indicator to the selected tab', async () => {
    const user = userEvent.setup()
    renderPage(<Dashboard />)

    const indicator = document.querySelector('.range-indicator') as HTMLElement
    expect(indicator.style.transform).toBe('translateX(44px)')
    await user.click(screen.getByRole('button', { name: 'ALL' }))
    expect(indicator.style.transform).toBe('translateX(132px)')
  })

  it('ignores a second delete click on the same row', async () => {
    const month = monthOf(new Date())
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        transactions: [
          { id: 't-nasi', date: `${month}-05`, kind: 'expense', amount: 12, accountId: null, toAccountId: null, category: 'makan', note: 'Nasi', relief: null },
        ],
      },
    })
    const user = userEvent.setup()
    renderPage(<Money />)

    fireEvent.click(screen.getByRole('button', { name: 'Buang Nasi' }))
    fireEvent.click(screen.getByRole('button', { name: 'Buang Nasi' }))
    await waitFor(() => expect(screen.queryByText('Nasi')).toBeNull())
    expect(await screen.findAllByText('Rekod dibuang')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Batal' }))
    expect(useHarta.getState().data.transactions).toHaveLength(1)
  })

  it('keeps Enter working on Quick Record buttons when the amount is empty', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<QuickRecord open onClose={onClose} />)

    screen.getByRole('button', { name: 'Tutup' }).focus()
    await user.keyboard('{Enter}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('stages dialogs and origin-aware selects with the shared ease-out token', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    const controls = readFileSync(resolve(process.cwd(), 'src/components/form-controls.tsx'), 'utf8')

    expect(css).toContain('--ease-out: cubic-bezier(0.16, 1, 0.3, 1)')
    expect(css).toContain('.harta-overlay[data-state="open"]')
    expect(css).toContain('.harta-dialog[data-state="open"]')
    expect(css).toContain('.harta-select-content[data-state="open"]')
    expect(css).toContain('prefers-reduced-motion: reduce')
    expect(css).not.toMatch(/@keyframes harta-dialog-(in|out)[\s\S]*?transform: translate\(-50%/)
    expect(controls).toContain('var(--radix-select-content-transform-origin)')
  })
})
