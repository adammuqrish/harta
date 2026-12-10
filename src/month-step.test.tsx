// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MonthStep } from './components/ui'

describe('MonthStep', () => {
  it('moves one month back and forward across a year boundary', () => {
    const onChange = vi.fn()
    render(<MonthStep month="2027-01" onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Bulan sebelum' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-12')

    fireEvent.click(screen.getByRole('button', { name: 'Bulan seterusnya' }))
    expect(onChange).toHaveBeenLastCalledWith('2027-02')
  })
})
