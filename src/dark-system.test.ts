import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('dark system', () => {
  it('defines dark tokens', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    expect(css).toContain('#0A101B')
    for (const token of ['--line-strong', '--accent-ink', '--error', '--accent-hover', '--accent-pressed']) {
      expect(css).toContain(token)
    }
    expect(css).toContain('.money-blur')
  })

  it('exports the new components', () => {
    const ui = readFileSync(new URL('./components/ui.tsx', import.meta.url), 'utf8')
    for (const n of ['Screen', 'Card', 'PageTitle', 'Button', 'Badge', 'Money', 'Divider', 'Section', 'Empty']) {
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

  it('uses raised overlays, a dim sidebar, softened accents and categorical chart tokens', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    expect(css).toContain('--bg: #0A101B')
    expect(css).toContain('--accent: #2FB58C')
    expect(css).toContain('--danger: #E5687C')
    expect(css).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.06)')
    expect(css).toContain('background: var(--panel-raised) !important')
    for (const token of ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5']) {
      expect(css).toContain(token)
    }

    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('border-r border-[var(--line)] bg-[var(--bg)]')
    expect(shell).not.toContain('ui-badge')

    const dialog = readFileSync(new URL('./components/dialog.tsx', import.meta.url), 'utf8')
    expect(dialog).toContain('bg-[var(--panel-raised)]')

    const controls = readFileSync(new URL('./components/form-controls.tsx', import.meta.url), 'utf8')
    expect(controls).toContain('bg-[var(--panel-raised)] text-[var(--text)] shadow-md')

    const ui = readFileSync(new URL('./components/ui.tsx', import.meta.url), 'utf8')
    expect(ui).toContain("activeClassName = 'bg-white/10 text-[var(--text)]'")
    expect(ui).toContain("inactiveClassName = 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--text)]'")

    const budget = readFileSync(new URL('./pages/Budget.tsx', import.meta.url), 'utf8')
    expect(budget).toContain("const TREND_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']")
  })

  it('migrates all pages to the dark system', () => {
    const pages = ['Dashboard.tsx','Update.tsx','Bucket.tsx','Accounts.tsx','Products.tsx','Plan.tsx','Settings.tsx','Money.tsx','Budget.tsx']
    for (const f of pages) {
      const code = readFileSync(new URL('./pages/' + f, import.meta.url), 'utf8')
      expect(code).toContain("from '../components/ui'")
      expect(code).not.toContain('fin-ui')
    }
  })
})
