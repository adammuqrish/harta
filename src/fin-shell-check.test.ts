import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('fin shell', () => {
  it('has five menu items and no start menu', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    expect(shell).toContain('Papan Pemuka')
    expect(shell).toContain('Belanja & Bajet')
    expect(shell).toContain('Pelaburan')
    expect(shell).toContain('Matlamat Kewangan')
    expect(shell).toContain('Tetapan')
    expect(shell).toContain('Rekod Pantas')
    expect(shell.toLowerCase()).not.toContain('start menu')
  })

  it('shows the backup banner above the page outlet', () => {
    const shell = readFileSync(new URL('./components/FinShell.tsx', import.meta.url), 'utf8')
    const banner = shell.indexOf('<BackupBanner />')
    const outlet = shell.indexOf('<Outlet />')

    expect(shell).toContain("import BackupBanner from './BackupBanner'")
    expect(banner).toBeGreaterThan(-1)
    expect(banner).toBeLessThan(outlet)
  })
})
