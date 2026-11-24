import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('aero skin', () => {
  it('has no dark green leftovers', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css.toLowerCase()).toContain('#3c7fb1')
    expect(css).not.toContain('#0d1014')
    expect(css).not.toContain('--jade-9')
  })
})
