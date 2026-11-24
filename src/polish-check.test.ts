import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('ui polish', () => {
  it('has no yellow callout left', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.rt-CalloutRoot')
    expect(css.toLowerCase()).not.toContain('#fff9db')
  })

  it('has glossy small buttons', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.w7-mini')
    expect(css).toContain('#707070')
  })
})
