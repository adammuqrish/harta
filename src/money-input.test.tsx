// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MoneyInput, formatCentsInput } from './components/form-controls'

afterEach(cleanup)

describe('formatCentsInput', () => {
  it('fills from the right starting at cents', () => {
    expect(formatCentsInput('1')).toBe('0.01')
    expect(formatCentsInput('12')).toBe('0.12')
    expect(formatCentsInput('123')).toBe('1.23')
    expect(formatCentsInput('12345')).toBe('123.45')
    expect(formatCentsInput('0.05')).toBe('0.05')
  })

  it('ignores separators and leading zeros', () => {
    expect(formatCentsInput('12.50')).toBe('12.50')
    expect(formatCentsInput('1,234.50')).toBe('1234.50')
    expect(formatCentsInput('000123')).toBe('1.23')
    expect(formatCentsInput('')).toBe('')
    expect(formatCentsInput('0')).toBe('')
  })
})

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return <MoneyInput aria-label="Jumlah (RM)" value={value} onChange={setValue} />
}

describe('MoneyInput', () => {
  it('types cents-first and backspaces one digit at a time', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const input = screen.getByLabelText('Jumlah (RM)') as HTMLInputElement

    await user.type(input, '12345')
    expect(input.value).toBe('123.45')
    expect([input.selectionStart, input.selectionEnd]).toEqual([6, 6])

    await user.keyboard('{Backspace}')
    expect(input.value).toBe('12.34')
  })

  it('selects saved value on focus and displays two decimals', async () => {
    const user = userEvent.setup()
    render(<Harness initial="100" />)
    const input = screen.getByLabelText('Jumlah (RM)') as HTMLInputElement

    expect(input.value).toBe('100.00')
    await user.click(input)
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(6)

    await user.type(input, '28')
    expect(input.value).toBe('0.28')
  })
})
