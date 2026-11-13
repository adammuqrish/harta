import { pool } from './db.js'

function toIso(value) {
  return value === null || value === undefined ? null : new Date(value).toISOString()
}

export async function readData() {
  const [accounts] = await pool.query(
    'select id, name, category, liquid, zakat, archived_at from accounts order by created_at, id',
  )
  const [balances] = await pool.query(
    'select account_id, `month`, amount from balances order by `month`, account_id',
  )
  const [settingsRows] = await pool.query('select * from settings where id = 1')
  const [goals] = await pool.query('select id, name, target, target_date from goals order by target_date')
  const s = settingsRows[0] ?? {}

  return {
    version: 1,
    settings: {
      goldPerGram: s.gold_per_gram ?? null,
      goldFetchedAt: toIso(s.gold_fetched_at),
      monthlySpend: s.monthly_spend ?? 0,
      haulStart: s.haul_start === null || s.haul_start === undefined ? null : String(s.haul_start).slice(0, 10),
      lastExportAt: toIso(s.last_export_at),
    },
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      liquid: Boolean(a.liquid),
      zakat: Boolean(a.zakat),
      archivedAt: a.archived_at,
    })),
    balances: balances.map((b) => ({
      accountId: b.account_id,
      month: b.month,
      amount: b.amount,
    })),
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      target: g.target,
      targetDate: String(g.target_date).slice(0, 10),
    })),
  }
}

// shortcut: the whole dataset is replaced on every save. Seven accounts and a few
// hundred balances make this instant, and there is one writer. Switch to per-row
// writes if a second writer or a large history ever appears.
export async function writeData(data) {
  const connection = await pool.getConnection()
  const { settings = {} } = data
  try {
    await connection.beginTransaction()

    await connection.query('delete from balances')
    await connection.query('delete from accounts')
    await connection.query('delete from goals')

    if (data.accounts.length > 0) {
      await connection.query(
        'insert into accounts (id, name, category, liquid, zakat, archived_at) values ?',
        [data.accounts.map((a) => [a.id, a.name, a.category, a.liquid ? 1 : 0, a.zakat ? 1 : 0, a.archivedAt ?? null])],
      )
    }
    if (data.balances.length > 0) {
      await connection.query('insert into balances (account_id, `month`, amount) values ?', [
        data.balances.map((b) => [b.accountId, b.month, b.amount]),
      ])
    }

    const goals = data.goals ?? []
    if (goals.length > 0) {
      await connection.query('insert into goals (id, name, target, target_date) values ?', [
        goals.map((g) => [g.id, g.name, g.target, g.targetDate]),
      ])
    }

    await connection.query(
      'update settings set gold_per_gram = ?, gold_fetched_at = ?, monthly_spend = ?, haul_start = ?, last_export_at = ? where id = 1',
      [
        settings.goldPerGram ?? null,
        settings.goldFetchedAt ? new Date(settings.goldFetchedAt) : null,
        settings.monthlySpend ?? 0,
        settings.haulStart ?? null,
        settings.lastExportAt ? new Date(settings.lastExportAt) : null,
      ],
    )

    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
