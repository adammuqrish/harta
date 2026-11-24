import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('fin shell', () => {
  it('has five menu items and no start menu', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('Dashboard')
    expect(shell).toContain('Expenses')
    expect(shell).toContain('Investments')
    expect(shell).toContain('Financial Goals')
    expect(shell).toContain('Utilities')
    expect(shell.toLowerCase()).not.toContain('start menu')
  })
})
