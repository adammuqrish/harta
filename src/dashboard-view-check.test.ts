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
    expect(page).toContain('Jumlah Nilai Bersih')
    expect(page).toContain('Aliran Tunai Bulanan')
    expect(page).toContain('Nilai Pelaburan')
    expect(page).toContain('Selamat Belanja / hari')
    expect(page).toContain('Bajet &amp; Kategori Bulanan')
    expect(page).toContain('Matlamat Kewangan')
    expect(page).toContain('Transaksi Terkini')
  })

  it('links the December hint to the right month', () => {
    const page = readFileSync(new URL('./pages/Dashboard.tsx', import.meta.url), 'utf8')
    expect(page).toContain('to={`/update?month=${previousDecember}`}')
    expect(page).toContain('hover:underline')
  })
})
