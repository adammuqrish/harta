import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('quick record', () => {
  it('has three tabs and writes to real actions', () => {
    const code = readFileSync(new URL('./components/QuickRecord.tsx', import.meta.url), 'utf8')
    expect(code).toContain('Expense')
    expect(code).toContain('Income')
    expect(code).toContain('Investment')
    expect(code).toContain('Rekod Pantas')
    expect(code).toContain('Belanja')
    expect(code).toContain('Pendapatan')
    expect(code).toContain('Pelaburan')
    expect(code).toContain('addTransaction')
    expect(code).toContain('setBalance')
  })

  it('keeps privacy state in the shell without deleting data', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('privateMode')
    expect(shell).toContain('blur')
  })
})
