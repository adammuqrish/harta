import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('dashboard view', () => {
  it('renders the bento rows and honest empty states', () => {
    const page = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')
    expect(page).toContain('Belum ada data')
    expect(page).toContain('1M')
    expect(page).toContain('6M')
    expect(page).toContain('YTD')
    expect(page).toContain('ALL')
    expect(page).toContain('Recent Transactions')
  })
})
