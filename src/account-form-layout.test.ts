import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function accounts(): string {
  return readFileSync(new URL('./pages/Accounts.tsx', import.meta.url), 'utf8')
}

describe('account form layout', () => {
  it('groups the form into clear sections', () => {
    const code = accounts()

    expect((code.match(/account-form-section/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect(code).toContain('account-form-primary')
    expect(code).toContain('account-form-pair grid grid-cols-1 gap-3 sm:grid-cols-2')
    expect(code).toContain('account-form-options')
    expect(code).toContain('account-form-footer')
    expect(code).not.toContain('grid grid-cols-1 gap-4 lg:grid-cols-2')
  })

  it('keeps account rows inside their column', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    const rowRule = css.match(/\.account-row-button\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(rowRule).toContain('width: 100%')
  })

  it('overrides native control sizing in the account form', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    const primaryRule = css.match(/\.account-form-primary input\s*\{([^}]*)\}/s)?.[1] ?? ''
    const triggerRule = css.match(/\.account-form-pair button\s*\{([^}]*)\}/s)?.[1] ?? ''
    const rowRule = css.match(/\.account-row-button\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(primaryRule).toContain('max-width: none')
    expect(primaryRule).toContain('width: 100%')
    expect(triggerRule).toContain('display: flex')
    expect(triggerRule).toContain('width: 100%')
    expect(triggerRule).toContain('margin-top: var(--harta-space-2)')
    expect(rowRule).toContain('margin: 0')
    expect(rowRule).toContain('justify-content: space-between')
  })

  it('uses balanced action buttons and aligned labels', () => {
    const code = accounts()

    expect(code).toContain('Button as HartaButton')
    expect(code).toContain("tone={open ? 'secondary' : 'primary'}")
    expect(code).toContain('tone="secondary"')
    expect(code).toContain('AlertDialog.Trigger asChild')
    expect(code).toContain('AlertDialog.Cancel asChild')
    expect(code).toContain('AlertDialog.Action asChild')
    expect(code).toContain('className="ui-button ui-button-danger account-form-action">Arkib akaun ini</button>')
    expect(code).toContain('className="ui-button ui-button-secondary account-form-action">Batal</button>')
    expect(code).toContain('className="ui-button ui-button-danger account-form-action" onClick={archiveEditing}>Arkib</button>')
    expect(code).not.toMatch(/AlertDialog\.(Trigger|Cancel|Action) className="ui-button/)
    expect(code).not.toMatch(/<Text as="label" size="2"[^>]*>\s*Bucket/)
  })
})
