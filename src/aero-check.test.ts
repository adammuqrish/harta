import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('aero skin', () => {
  it('has no dark green leftovers', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css.toLowerCase()).toContain('#3c7fb1')
    expect(css).not.toContain('#0d1014')
    expect(css).not.toContain('--jade-9')
  })

  it('has no dark tooltip', () => {
    const chart = readFileSync(new URL('./components/NetworthChart.tsx', import.meta.url), 'utf8')
    expect(chart).not.toContain('#1c1d24')
  })

  it('overrides tokens on the Radix root', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.radix-themes')
  })

  it('gives inputs a 44px target on the actual border element', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.rt-TextFieldRoot')
    expect(css).toContain('min-height: 44px')
  })
})
