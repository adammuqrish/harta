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

export async function readData() {
  const [accounts] = await pool.query(
    'select id, name, category, liquid, zakat, archived_at from accounts order by created_at, id',
  )
  const [balances] = await pool.query(
    'select account_id, `month`, amount from balances order by `month`, account_id',
  )
  const [settingsRows] = await pool.query('select * from settings where id = 1')
  const [goals] = await pool.query('select id, name, target, target_date from goals order by target_date')
  const [expenses] = await pool.query(
    'select id, spent_on, amount, category, note, relief from expenses order by spent_on desc, id',
  )
  const [budgets] = await pool.query('select `month`, category, amount from budgets')
  const [incomes] = await pool.query(
    'select id, earned_on, source, amount from incomes order by earned_on desc, id',
  )
  const [bills] = await pool.query('select id, name, amount, due_day from bills order by due_day, name')
  const [payments] = await pool.query('select bill_id, `month` from bill_payments order by `month`')
  const s = settingsRows[0] ?? {}

  return {
    version: 1,
    settings: {
      goldPerGram: s.gold_per_gram ?? null,
      goldFetchedAt: toIso(s.gold_fetched_at),
      monthlySpend: s.monthly_spend ?? 0,
      haulStart: toDate(s.haul_start),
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
      targetDate: toDate(g.target_date),
    })),
    expenses: expenses.map((e) => ({
      id: e.id,
      date: toDate(e.spent_on),
      amount: e.amount,
      category: e.category,
      note: e.note,
      relief: e.relief,
    })),
    budgets: budgets.map((b) => ({ month: b.month, category: b.category, amount: b.amount })),
    incomes: incomes.map((i) => ({
      id: i.id,
      date: toDate(i.earned_on),
      source: i.source,
      amount: i.amount,
    })),
    bills: bills.map((b) => ({ id: b.id, name: b.name, amount: b.amount, dueDay: b.due_day })),
    billPayments: payments.map((p) => ({ billId: p.bill_id, month: p.month })),
  }
}

// shortcut: the whole dataset is replaced on every save. A few thousand rows make this
// instant for one user. Switch to per-row writes if a second writer appears.
export async function writeData(data) {
  const connection = await pool.getConnection()
  const { settings = {} } = data
  try {
    await connection.beginTransaction()

    await connection.query('delete from bill_payments')
    await connection.query('delete from bills')
    await connection.query('delete from budgets')
    await connection.query('delete from expenses')
    await connection.query('delete from incomes')
    await connection.query('delete from balances')
    await connection.query('delete from goals')
    await connection.query('delete from accounts')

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
    if ((data.goals ?? []).length > 0) {
      await connection.query('insert into goals (id, name, target, target_date) values ?', [
        data.goals.map((g) => [g.id, g.name, g.target, g.targetDate]),
      ])
    }
    if ((data.expenses ?? []).length > 0) {
      await connection.query(
        'insert into expenses (id, spent_on, amount, category, note, relief) values ?',
        [data.expenses.map((e) => [e.id, e.date, e.amount, e.category, e.note ?? '', e.relief ?? null])],
      )
    }
    if ((data.incomes ?? []).length > 0) {
      await connection.query('insert into incomes (id, earned_on, source, amount) values ?', [
        data.incomes.map((i) => [i.id, i.date, i.source, i.amount]),
      ])
    }
    if ((data.budgets ?? []).length > 0) {      await connection.query('insert into budgets (`month`, category, amount) values ?', [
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
