import { pool } from './db.js'

function toIso(value) {
  return value === null || value === undefined ? null : new Date(value).toISOString()
}

function toDate(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value.slice(0, 10)
  const d = new Date(value)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function goldHistory(rows) {
  return rows.map((r) => ({ date: toDate(r.price_date), pricePerGram: r.price_per_gram }))
}

export async function readData() {
  const [
    [accounts],
    [balances],
    [settingsRows],
    [goals],
    [transactions],
    [budgets],
    [bills],
    [payments],
    [pots],
    [goldRows],
  ] = await Promise.all([
    pool.query(
      'select id, name, category, liquid, zakat, performance, bucket, archived_at from accounts order by created_at, id',
    ),
    pool.query(
      'select account_id, `month`, amount, contribution, withdrawal from balances order by `month`, account_id',
    ),
    pool.query('select * from settings where id = 1'),
    pool.query('select id, name, target, target_date from goals order by target_date'),
    pool.query(
      'select id, occurred_on, kind, amount, account_id, to_account_id, category, note, relief from transactions order by occurred_on desc, id',
    ),
    pool.query('select `month`, category, amount from budgets'),
    pool.query('select id, name, amount, due_day from bills order by due_day, name'),
    pool.query('select bill_id, `month` from bill_payments order by `month`'),
    pool.query('select id, name, target, sort_order from pots order by sort_order'),
    // the table only exists after the migration, so an old database still loads
    pool.query('select price_date, price_per_gram from gold_prices order by price_date').catch(() => [[]]),
  ])
  const s = settingsRows[0] ?? {}

  return {
    version: 1,
    settings: {
      goldPerGram: s.gold_per_gram ?? null,
      goldFetchedAt: toIso(s.gold_fetched_at),
      monthlySpend: s.monthly_spend ?? 0,
      haulStart: toDate(s.haul_start),
      lastExportAt: toIso(s.last_export_at),
      rev: s.rev ?? 0,
    },
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      liquid: Boolean(a.liquid),
      zakat: Boolean(a.zakat),
      performance: a.performance == null ? undefined : Boolean(a.performance),
      bucket: a.bucket ?? undefined,
      archivedAt: a.archived_at,
    })),
    balances: balances.map((b) => ({
      accountId: b.account_id,
      month: b.month,
      amount: b.amount,
      contribution: b.contribution ?? 0,
      withdrawal: b.withdrawal ?? 0,
    })),
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      target: g.target,
      targetDate: toDate(g.target_date),
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      date: toDate(t.occurred_on),
      kind: t.kind,
      amount: t.amount,
      accountId: t.account_id,
      toAccountId: t.to_account_id,
      category: t.category,
      note: t.note,
      relief: t.relief,
    })),
    budgets: budgets.map((b) => ({ month: b.month, category: b.category, amount: b.amount })),
    bills: bills.map((b) => ({ id: b.id, name: b.name, amount: b.amount, dueDay: b.due_day })),
    billPayments: payments.map((p) => ({ billId: p.bill_id, month: p.month })),
    pots: pots.map((p, index) => ({
      id: p.id,
      name: p.name,
      target: p.target,
      order: p.sort_order ?? index,
    })),
    goldPrices: goldHistory(goldRows),
  }
}

export async function saveGoldPrice({ goldPerGram, fetchedAt }) {
  await pool.query('update settings set gold_per_gram = ?, gold_fetched_at = ? where id = 1', [
    goldPerGram,
    new Date(fetchedAt),
  ])
}

// one row per day; a later fetch on the same day replaces the earlier price
export async function saveGoldHistory({ goldPerGram, fetchedAt }) {
  await pool.query(
    'insert into gold_prices (price_date, price_per_gram) values (?, ?) on duplicate key update price_per_gram = ?',
    [toDate(new Date(fetchedAt)), goldPerGram, goldPerGram],
  )
}

// shortcut: the whole dataset is replaced on every save. A few thousand rows make this
// instant for one user. Switch to per-row writes if a second writer appears.
export async function writeData(data) {
  const connection = await pool.getConnection()
  const { settings = {} } = data
  const expectedRev = settings.rev ?? 0
  try {
    await connection.beginTransaction()

    // fail fast if another tab saved after this one loaded
    const [guard] = await connection.query(
      'update settings set rev = rev + 1 where id = 1 and rev = ?',
      [expectedRev],
    )
    if (guard.affectedRows === 0) {
      await connection.rollback()
      return { stale: true, rev: expectedRev }
    }

    await connection.query('delete from bill_payments')
    await connection.query('delete from bills')
    await connection.query('delete from pots')
    await connection.query('delete from budgets')
    await connection.query('delete from transactions')
    await connection.query('delete from balances')
    await connection.query('delete from goals')
    await connection.query('delete from accounts')

    if (data.accounts.length > 0) {
      await connection.query(
        'insert into accounts (id, name, category, liquid, zakat, performance, bucket, archived_at) values ?',
        [
          data.accounts.map((a) => {
            const performance =
              a.performance ?? (a.category === 'retirement' || a.category === 'fund')
            return [a.id, a.name, a.category, a.liquid ? 1 : 0, a.zakat ? 1 : 0, performance ? 1 : 0, a.bucket ?? null, a.archivedAt ?? null]
          }),
        ],
      )
    }
    if (data.balances.length > 0) {
      await connection.query(
        'insert into balances (account_id, `month`, amount, contribution, withdrawal) values ?',
        [data.balances.map((b) => [b.accountId, b.month, b.amount, b.contribution ?? 0, b.withdrawal ?? 0])],
      )
    }
    if ((data.goals ?? []).length > 0) {
      await connection.query('insert into goals (id, name, target, target_date) values ?', [
        data.goals.map((g) => [g.id, g.name, g.target, g.targetDate]),
      ])
    }
    if ((data.transactions ?? []).length > 0) {
      await connection.query(
        'insert into transactions (id, occurred_on, kind, amount, account_id, to_account_id, category, note, relief) values ?',
        [
          data.transactions.map((t) => [
            t.id,
            t.date,
            t.kind,
            t.amount,
            t.accountId ?? null,
            t.toAccountId ?? null,
            t.category ?? null,
            t.note ?? '',
            t.relief ?? null,
          ]),
        ],
      )
    }
    if ((data.budgets ?? []).length > 0) {
      await connection.query('insert into budgets (`month`, category, amount) values ?', [
        data.budgets.map((b) => [b.month, b.category, b.amount]),
      ])
    }
    if ((data.bills ?? []).length > 0) {
      await connection.query('insert into bills (id, name, amount, due_day) values ?', [
        data.bills.map((b) => [b.id, b.name, b.amount, b.dueDay]),
      ])
    }
    if ((data.billPayments ?? []).length > 0) {
      await connection.query('insert into bill_payments (bill_id, `month`) values ?', [
        data.billPayments.map((p) => [p.billId, p.month]),
      ])
    }
    if ((data.pots ?? []).length > 0) {
      await connection.query('insert into pots (id, name, target, sort_order) values ?', [
        data.pots.map((p) => [p.id, p.name, p.target, p.order]),
      ])
    }

    // gold_per_gram is written only by saveGoldPrice, so a tab with an old copy cannot overwrite it
    await connection.query(
      'update settings set monthly_spend = ?, haul_start = ?, last_export_at = ? where id = 1',
      [
        settings.monthlySpend ?? 0,
        settings.haulStart ?? null,
        settings.lastExportAt ? new Date(settings.lastExportAt) : null,
      ],
    )

    await connection.commit()
    return { stale: false, rev: expectedRev + 1 }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
