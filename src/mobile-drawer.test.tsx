// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FinShell from './components/FinShell'

afterEach(cleanup)

describe('mobile navigation drawer', () => {
  it('opens a full-height left-pinned dialog when the menu button is clicked', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <FinShell />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Buka menu' }))

    const dialog = screen.getByRole('dialog', { name: 'Menu navigasi' })
    for (const cls of ['!fixed', '!inset-y-0', '!left-0', '!top-0', '!z-50', '!translate-x-0', '!translate-y-0']) {
      expect(dialog.className.split(/\s+/)).toContain(cls)
    }
  })

  it('hides the menu button on desktop via a wrapper rather than the icon button', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <FinShell />
      </MemoryRouter>,
    )

    const button = screen.getByRole('button', { name: 'Buka menu' })
    expect(button.className.split(/\s+/)).not.toContain('md:hidden')
    expect(button.parentElement?.className.split(/\s+/)).toContain('md:hidden')
  })
})
