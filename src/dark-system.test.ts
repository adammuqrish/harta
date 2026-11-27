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
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    expect(main).not.toContain('@radix-ui/themes')
    expect(main).toContain('theme="dark"')
    expect(css).toContain('color-scheme: dark')
  })

  it('has active parent and collapsible submenus', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('openGroups')
    expect(shell).toContain('ChevronDown')
    expect(shell).toContain('bg-[var(--accent)]/10')
  })

  it('migrates all pages to the dark system', () => {
    const pages = ['Dashboard.tsx','Update.tsx','Bucket.tsx','Accounts.tsx','Products.tsx','Plan.tsx','Settings.tsx','Money.tsx','Budget.tsx']
    for (const f of pages) {
      const code = readFileSync(new URL('./pages/' + f, import.meta.url), 'utf8')
      expect(code).toContain("from '../components/ui'")
      expect(code).not.toContain('fin-ui')
    }
  })

  it('uses dark chart colours', () => {
    const chart = readFileSync(new URL('./components/NetworthChart.tsx', import.meta.url), 'utf8')
    expect(chart).toContain('#34D399')
  })
})
