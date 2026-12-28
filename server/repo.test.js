import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

describe('schema.sql', () => {
  it('fits the longest bill transaction id in transactions.id', () => {
    // 'bill-' + 36-char uuid + '-YYYY-MM' = 49 chars
    const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
    const table = schema.match(/create table if not exists transactions \(([\s\S]*?)\) engine/i)[1]
    const width = Number(table.match(/\bid\s+varchar\((\d+)\)/i)[1])
    expect(width).toBeGreaterThanOrEqual(49)
  })
})

// Runs only against a scratch database named in TEST_DB_NAME. It wipes that database's rows.
const scratch = process.env.TEST_DB_NAME

describe.skipIf(!scratch)('repo rev guard and readData mapping', () => {
  let repo
  let db

  beforeAll(async () => {
    if (scratch.trim().toLowerCase() === 'harta') throw new Error('TEST_DB_NAME must not be the live database.')
    process.env.DB_NAME = scratch
    repo = await import('./repo.js')
    db = await import('./db.js')
  })

  afterAll(async () => {
    await db?.pool.end()
  })

  it('returns stale on a second save with the same rev and keeps the first data', async () => {
    const { settings } = await repo.readData()
    const payload = {
      version: 1,
      settings: { rev: settings.rev, monthlySpend: 1 },
      accounts: [
        { id: 'uji-a1', name: 'Uji', category: 'cash', liquid: true, zakat: false, archivedAt: null },
      ],
      balances: [{ accountId: 'uji-a1', month: '2026-11', amount: 100 }],
    }

    const first = await repo.writeData(payload)
    expect(first).toEqual({ stale: false, rev: settings.rev + 1 })

    const second = await repo.writeData({
      ...payload,
      balances: [{ accountId: 'uji-a1', month: '2026-11', amount: 999 }],
    })
    expect(second).toEqual({ stale: true, rev: settings.rev })

    const data = await repo.readData()
    expect(data.settings.rev).toBe(settings.rev + 1)
    expect(data.accounts).toEqual([
      expect.objectContaining({ id: 'uji-a1', liquid: true, zakat: false, archivedAt: null }),
    ])
    expect(data.balances).toEqual([
      expect.objectContaining({ accountId: 'uji-a1', month: '2026-11', amount: 100 }),
    ])
  })
})
