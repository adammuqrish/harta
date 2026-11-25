import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('global design system', () => {
  it('defines one control and spacing scale', () => {
    const css = src('./index.css')

    expect(css).toContain('--control-height: 44px')
    expect(css).toContain('--control-padding-x: 12px')
    expect(css).toContain('--harta-space-2: 8px')
    expect(css).toContain('--harta-space-3: 12px')
    expect(css).toContain('--harta-space-4: 16px')
    expect(css).toContain('.ui-control')
    expect(css).toContain('.ui-card')
    expect(css).toContain('.ui-badge')
  })

  it('uses shared control classes in forms and navigation', () => {
    expect(src('./components/ui.tsx')).toContain('ui-button')
    expect(src('./components/ui.tsx')).toContain('ui-badge')
    expect(src('./components/ui.tsx')).toContain('ui-card')
    expect(src('./components/QuickRecord.tsx')).toContain('ui-control')
    expect(src('./components/FinShell.tsx')).toContain('ui-badge')
  })

  it('avoids stretched cards and cramped page grids', () => {
    expect(src('./pages/Budget.tsx')).toContain('items-start')
    expect(src('./pages/Budget.tsx')).toContain('lg:grid-cols-2')
    expect(src('./pages/Products.tsx')).toContain('items-start')
    expect(src('./pages/Update.tsx')).not.toContain('className="h-full"')
    expect(src('./pages/Dashboard.tsx')).toContain('items-start')
  })
})
