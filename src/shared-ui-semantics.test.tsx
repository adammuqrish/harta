// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Alert, Bar, IconButton, SearchInput, Tabs } from './components/ui'
import { Switch } from './components/form-controls'

afterEach(cleanup)

describe('shared UI semantics', () => {
  it('gives Alert sensible default roles and allows override', () => {
    render(
      <>
        <Alert tone="danger">Ralat</Alert>
        <Alert tone="warning">Amaran</Alert>
        <Alert tone="success">Berjaya</Alert>
        <Alert tone="info" role="alert">Maklumat</Alert>
      </>,
    )

    expect(screen.getByText('Ralat').getAttribute('role')).toBe('alert')
    expect(screen.getByText('Amaran').getAttribute('role')).toBe('status')
    expect(screen.getByText('Berjaya').getAttribute('role')).toBe('status')
    expect(screen.getByText('Maklumat').getAttribute('role')).toBe('alert')
  })

  it('supports arrow and home/end keyboard navigation on Tabs', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [value, setValue] = useState('a')
      return (
        <Tabs
          aria-label="Pilihan"
          prefix="test-tabs"
          panelId="test-panel"
          items={[{ value: 'a', label: 'Satu' }, { value: 'b', label: 'Dua' }, { value: 'c', label: 'Tiga' }]}
          value={value}
          onValueChange={setValue}
        />
      )
    }
    render(<Harness />)

    expect(screen.getByRole('tablist', { name: 'Pilihan' })).toBeTruthy()
    const first = screen.getByRole('tab', { name: 'Satu' })
    expect(first.getAttribute('aria-selected')).toBe('true')
    expect(first.getAttribute('tabindex')).toBe('0')
    expect(first.getAttribute('aria-controls')).toBe('test-panel')
    expect(screen.getByRole('tab', { name: 'Dua' }).getAttribute('tabindex')).toBe('-1')

    first.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Dua' }).getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Dua' }))

    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Tiga' }).getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Tiga' }))

    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Satu' }).getAttribute('aria-selected')).toBe('true')

    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Tiga' }).getAttribute('aria-selected')).toBe('true')
  })

  it('toggles Switch immediately and respects disabled', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [checked, setChecked] = useState(false)
      return (
        <>
          <Switch aria-label="Bayar bil" checked={checked} onCheckedChange={setChecked} />
          <Switch aria-label="Terkunci" checked disabled onCheckedChange={() => {}} />
        </>
      )
    }
    render(<Harness />)

    const toggle = screen.getByRole('switch', { name: 'Bayar bil' })
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    await user.click(toggle)
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect((screen.getByRole('switch', { name: 'Terkunci' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('exposes Bar as a clamped progressbar', () => {
    render(<Bar value={150} max={100} label="Makan" />)
    const bar = screen.getByRole('progressbar', { name: 'Makan' })
    expect(bar.getAttribute('aria-valuemin')).toBe('0')
    expect(bar.getAttribute('aria-valuemax')).toBe('100')
    expect(bar.getAttribute('aria-valuenow')).toBe('100')
  })

  it('passes input props through SearchInput and IconButton', async () => {
    const user = userEvent.setup()
    render(
      <>
        <SearchInput id="cari" aria-label="Cari transaksi" data-compact-input placeholder="Cari" />
        <IconButton aria-label="Buang" disabled />
      </>,
    )
    const input = screen.getByLabelText('Cari transaksi')
    expect(input.getAttribute('data-compact-input')).toBe('true')
    await user.type(input, 'nasi')
    expect((input as HTMLInputElement).value).toBe('nasi')
    expect((screen.getByRole('button', { name: 'Buang' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
