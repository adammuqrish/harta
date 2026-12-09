import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('Dashboard chart tooltip', () => {
  it('uses dark panel tokens for its surface and text', () => {
    const code = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')
    const start = code.indexOf('<Tooltip')
    const tooltip = code.slice(start, code.indexOf('/>', start) + 2)

    expect(tooltip).toContain("background: 'var(--panel)'")
    expect(tooltip).toContain("border: '1px solid var(--line)'")
    expect(tooltip).toContain('borderRadius: 10')
    expect(tooltip).toContain('fontSize: 12')
    expect(tooltip).toMatch(/padding:\s*\d+/)
    expect(tooltip).toContain("labelStyle={{ color: 'var(--muted)' }}")
    expect(tooltip).toContain("itemStyle={{ color: 'var(--text)' }}")
    expect(tooltip).toContain('<span data-money>{formatRM(Number(v))}</span>')
  })
})
