import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('fin ui', () => {
  it('exports the shared pieces', () => {
    const code = readFileSync(new URL('./components/fin-ui.tsx', import.meta.url), 'utf8')
    for (const name of ['Panel', 'PageHead', 'FinButton', 'Money', 'Bar', 'Empty']) {
      expect(code).toContain(name)
    }
  })

  it('has no bottom tabs', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).not.toContain('Wang Saya')
    expect(shell).not.toContain('Kemas kini')
  })
})
