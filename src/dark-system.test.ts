import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('dark system', () => {
  it('defines dark tokens', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    expect(css).toContain('#0B1220')
    expect(css).toContain('.money-blur')
  })

  it('exports the new components', () => {
    const ui = readFileSync(new URL('./components/ui.tsx', import.meta.url), 'utf8')
    for (const n of ['Screen', 'Card', 'PageTitle', 'Button', 'Badge', 'Money', 'Field', 'Divider', 'Section', 'Empty']) {
      expect(ui).toContain(n)
    }
  })

  it('uses dark theme', () => {
    const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8')
    expect(main).toContain('appearance="dark"')
    expect(main).toContain('theme="dark"')
  })

  it('has active parent and collapsible submenus', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('openGroups')
    expect(shell).toContain('ChevronDown')
    expect(shell).toContain('bg-[var(--accent)]/10')
  })
})
