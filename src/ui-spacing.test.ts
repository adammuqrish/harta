import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { load } from 'cheerio'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Field } from './components/ui'
import Budget from './pages/Budget'
import Money from './pages/Money'
import Update from './pages/Update'
import Accounts from './pages/Accounts'
import Plan from './pages/Plan'
import App from './App'
import FinShell from './components/FinShell'
import QuickRecord from './components/QuickRecord'

vi.mock('./data/store', async () => {
  const { EMPTY_DATA } = await import('./data/types')
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const haul = new Date(now)
  haul.setDate(haul.getDate() - 30)
  const haulStart = `${haul.getFullYear()}-${String(haul.getMonth() + 1).padStart(2, '0')}-${String(haul.getDate()).padStart(2, '0')}`

  return {
    useHarta: () => ({
      data: {
        ...EMPTY_DATA,
        settings: { ...EMPTY_DATA.settings, goldPerGram: 300, haulStart },
        accounts: [
          {
            id: 'account-1',
            name: 'ASB',
            category: 'fund',
            liquid: false,
            zakat: true,
            performance: true,
            bucket: 'investment',
            archivedAt: null,
          },
          {
            id: 'account-2',
            name: 'Maybank',
            category: 'cash',
            liquid: true,
            zakat: false,
            performance: false,
            bucket: 'spending',
            archivedAt: null,
          },
        ],
        balances: [
          { accountId: 'account-1', month, amount: 1000, contribution: 100 },
          { accountId: 'account-2', month, amount: 500 },
        ],
        bills: [{ id: 'bill-1', name: 'Internet', amount: 120, dueDay: 5 }],
        transactions: [
          {
            id: 'tx-1',
            date: `${month}-15`,
            kind: 'expense',
            amount: 12,
            accountId: null,
            toAccountId: null,
            category: 'makan',
            note: 'Nasi lemak',
            relief: null,
          },
        ],
      },
      status: 'ready',
      saveError: false,
      conflict: false,
      reload: vi.fn(),
      dispatch: vi.fn(),
    }),
  }
})

describe('ui spacing', () => {
  it('separates field hints from inputs by 8px', () => {
    const html = renderToStaticMarkup(
      createElement(Field, {
        label: 'Bulan',
        hint: 'Pilih bulan',
        children: createElement('input', { type: 'month' }),
      }),
    )

    expect(html).toContain('mt-2')
    expect(html).not.toContain('mt-1')
  })

  it('cards the bill and relief sections with a small bill action', () => {
    const $ = load(renderToStaticMarkup(createElement(Budget)))
    const billHeading = $('h2').filter((_, element) => $(element).text().trim() === 'Bil bulan ini')
    const reliefHeading = $('h2').filter((_, element) => $(element).text().trim().startsWith('Pelepasan cukai'))

    expect(billHeading.length).toBe(1)
    expect(billHeading.parent().next('section').length).toBe(1)
    expect(billHeading.parent().find('button').hasClass('min-h-8')).toBe(true)
    expect(reliefHeading.length).toBe(1)
    expect(reliefHeading.parent().next('section').length).toBe(1)
  })

  it('keeps the transaction list compact', () => {
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/duit'] }, createElement(Money)),
    )
    const $ = load(html)

    expect($('body').text()).toContain('Nasi lemak')
    expect($('table').length).toBe(1)
    expect($('table').closest('section').hasClass('max-w-[760px]')).toBe(true)
  })

  it('moves the update save action to the section header', () => {
    const $ = load(renderToStaticMarkup(createElement(Update)))
    const heading = $('h2').filter((_, element) => $(element).text().trim() === 'Baki bulanan')
    const save = heading.parent().find('button')

    expect(heading.length).toBe(1)
    expect(save.length).toBe(1)
    expect(save.hasClass('w-full')).toBe(false)
    expect($('.my-3').length).toBeGreaterThanOrEqual(1)
    expect($('input[type=month]').closest('.rt-TextFieldRoot').hasClass('w-[220px]')).toBe(true)
  })

  it('keeps account hover inside rounded rows with visible dividers', () => {
    const $ = load(renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/accounts'] }, createElement(Accounts)),
    ))
    const accountRow = $('button').filter((_, element) => $(element).text().trim().startsWith('ASB'))

    expect(accountRow.length).toBe(1)
    expect(accountRow.parent().hasClass('rounded-lg')).toBe(true)
    expect($('.my-3').length).toBeGreaterThanOrEqual(1)
    expect($('.category-grid').length).toBe(0)
  })

  it('spaces the haul date and its helper text by 8px', () => {
    const $ = load(renderToStaticMarkup(createElement(Plan)))
    const dateInput = $('input[type=date]')
    const helper = $('p').filter((_, element) => $(element).text().includes('Haul belum cukup'))

    expect(dateInput.length).toBe(1)
    expect(dateInput.closest('.rt-TextFieldRoot').attr('style')).toMatch(/margin-top:\s*8px/)
    expect(helper.length).toBe(1)
    expect(helper.hasClass('mt-2')).toBe(true)
  })

  it('keeps Settings in the sidebar without Utilities', () => {
    const $ = load(renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/settings'] }, createElement(FinShell)),
    ))

    expect($('nav a[href="/settings"]').length).toBe(1)
    expect($('nav a[href="/lagi"]').length).toBe(0)
    expect($('nav').text()).not.toContain('Utilities')
    const menuButton = $('header button[aria-label="Buka menu"]')
    expect(menuButton.length).toBe(1)
    expect(menuButton.hasClass('min-h-11')).toBe(true)
    expect(menuButton.hasClass('min-w-11')).toBe(true)
    expect(menuButton.attr('aria-haspopup')).toBe('dialog')
  })

  it('removes the Lagi route', () => {
    const $ = load(renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/lagi'] }, createElement(App)),
    ))

    expect($('main h1').text()).not.toContain('Lagi')
  })

  it('spaces quick record labels from inputs by 8px', () => {
    const $ = load(renderToStaticMarkup(createElement(QuickRecord, { open: true, onClose: vi.fn() })))

    expect($('label input[type="number"]').hasClass('mt-2')).toBe(true)
    expect($('label input:not([type])').hasClass('mt-2')).toBe(true)
    expect($('label select').hasClass('mt-2')).toBe(true)
  })

  it('handles unknown routes without a router warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      renderToStaticMarkup(
        createElement(MemoryRouter, { initialEntries: ['/lagi'] }, createElement(App)),
      )
      expect(warn).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})
