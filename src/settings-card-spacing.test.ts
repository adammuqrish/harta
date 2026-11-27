import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('settings card spacing', () => {
  it('uses one consistent vertical spacing system inside both cards', () => {
    const settings = src('./pages/Settings.tsx')
    expect((settings.match(/space-y-3/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect(settings).not.toContain('mt="1"')
    expect(settings).not.toContain('mt="3"')
  })

  it('keeps flex-wrap, self-start and content-height cards', () => {
    const settings = src('./pages/Settings.tsx')
    expect(settings).toContain('flex flex-wrap gap-4')
    expect(settings).toContain('self-start')
    expect(settings).toContain('w-full self-start md:w-[calc(50%-0.5rem)]')
  })
})
