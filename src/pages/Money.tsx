import { useEffect, useState } from 'react'
import { useHarta } from '../data/store'
import type { Bill, Expense } from '../data/types'
import { EXPENSE_CATEGORIES, RELIEFS } from '../data/labels'
import { dateOf, formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import {
  billTotals,
  budgetLeft,
  carriedBudgets,
  monthlyBudgetTotal,
  reliefTotals,
  spentByCategory,
  spentInMonth,
} from '../lib/budget'

const CATEGORY_NAME: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c.name]),
)

export default function Money() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('makan')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateOf(new Date()))
  const [relief, setRelief] = useState('')
  const [billOpen, setBillOpen] = useState(false)
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})
  const [lastDeleted, setLastDeleted] = useState<Expense | null>(null)

  useEffect(() => {
    if (lastDeleted === null) return
    const timer = setTimeout(() => setLastDeleted(null), 6000)
    return () => clearTimeout(timer)
  }, [lastDeleted])

  const monthExpenses = data.expenses
    .filter((e) => e.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const spent = spentInMonth(data.expenses, month)
  const byCategory = spentByCategory(data.expenses, month)
  const effectiveBudgets = carriedBudgets(data.budgets, month)
  const budgetTotal = monthlyBudgetTotal(effectiveBudgets, month)
  const left = budgetLeft(effectiveBudgets, data.expenses, month)
  const bills = billTotals(data.bills, data.billPayments, month)
  const reliefs = reliefTotals(data.expenses, month.slice(0, 4))
  const reliefTotal = reliefs.reduce((sum, r) => sum + r.spent, 0)

  function addExpense() {
    const value = parseAmount(amount)
    if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    const expense: Expense = {
      id: crypto.randomUUID(),
      date,
      amount: value,
      category,
      note: note.trim(),
      relief: relief === '' ? null : relief,
    }
    dispatch({ type: 'addExpense', expense })
    setAmount('')
    setNote('')
    setRelief('')
    setOpen(false)
  }

  function addBill() {
    const value = parseAmount(billAmount)
    const day = Number(billDay)
    if (!billName.trim() || value === null || !Number.isInteger(day) || day < 1 || day > 31) return
    const bill: Bill = { id: crypto.randomUUID(), name: billName.trim(), amount: value, dueDay: day }
    dispatch({ type: 'addBill', bill })
    setBillName('')
    setBillAmount('')
    setBillDay('1')
    setBillOpen(false)
  }

  function budgetFor(categoryId: string): string {
    const edit = budgetEdits[categoryId]
    if (edit !== undefined) return edit
    const existing = effectiveBudgets.find((b) => b.category === categoryId)
    return existing === undefined ? '' : String(existing.amount)
  }

  function saveBudget(categoryId: string) {
    const edit = budgetEdits[categoryId]
    if (edit === undefined) return
    // a half-typed number must not silently become a zero budget
    if (edit.trim() !== '' && parseAmount(edit) === null) {
      setBudgetEdits((current) => {
        const next = { ...current }
        delete next[categoryId]
        return next
      })
      return
    }
    dispatch({ type: 'setBudget', month, category: categoryId, amount: parseAmount(edit) ?? 0 })
    setBudgetEdits((current) => {
      const next = { ...current }
      delete next[categoryId]
      return next
    })
  }

  const paidIds = new Set(
    data.billPayments.filter((p) => p.month === month).map((p) => p.billId),
  )

  return (
    <>
      <h1>Duit</h1>

      <div className="hero">
        <div className="micro">Boleh belanja lagi</div>
        <div className="num">{budgetTotal === 0 ? formatRM(0) : formatRM(left)}</div>
        <div className="inline" style={{ marginTop: 8, gap: 10 }}>
          <span className="muted">Belanja {formatMonth(month)}: {formatRM(spent)}</span>
          {budgetTotal > 0 && <span className="muted">Bajet: {formatRM(budgetTotal)}</span>}
        </div>
      </div>

      <label className="label" style={{ marginBottom: 14 }}>
        Bulan
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </label>

      <div className="inline" style={{ marginBottom: 12 }}>
        <button className="btn-primary" onClick={() => setOpen(!open)}>
          {open ? 'Tutup' : '+ Belanja'}
        </button>
      </div>

      {open && (
        <div className="card">
          <div className="stack">
            <label className="label">
              Jumlah (RM)
              <input
                type="number"
                min="0"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                autoFocus
              />
            </label>
            <label className="label">
              Kategori
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              Nota
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nasi lemak" />
            </label>
            <label className="label">
              Tarikh
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="label">
              Pelepasan cukai (pilihan)
              <select value={relief} onChange={(e) => setRelief(e.target.value)}>
                <option value="">Tiada</option>
                {RELIEFS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-primary" onClick={addExpense} disabled={parseAmount(amount) === null}>
              Simpan belanja
            </button>
          </div>
        </div>
      )}

      {lastDeleted && (
        <div className="banner">
          Belanja dibuang.{' '}
          <button
            className="btn-ghost"
            onClick={() => {
              dispatch({ type: 'addExpense', expense: lastDeleted })
              setLastDeleted(null)
            }}
          >
            Batal
          </button>
        </div>
      )}

      <div className="section-title">Belanja {formatMonth(month)}</div>
      {monthExpenses.length === 0 && <p className="muted">Belum ada belanja bulan ini.</p>}
      {monthExpenses.map((expense) => (
        <div className="li" key={expense.id}>
          <span className="name">
            {expense.note || CATEGORY_NAME[expense.category] || expense.category}
            <span className="muted" style={{ fontSize: '0.72rem' }}>
              {' '}
              · {expense.date.slice(8, 10)}/{expense.date.slice(5, 7)}
              {expense.relief ? ` · ${reliefName(expense.relief)}` : ''}
            </span>
          </span>
          <span className="amt">{formatRM(expense.amount)}</span>
          <button
            className="btn-ghost"
            aria-label={`Buang belanja ${expense.note || CATEGORY_NAME[expense.category] || expense.category}`}
            onClick={() => {
              setLastDeleted(expense)
              dispatch({ type: 'removeExpense', id: expense.id })
            }}
          >
            ×
          </button>
        </div>
      ))}

      <div className="section-title">Bajet bulan ini</div>
      {EXPENSE_CATEGORIES.map((c) => {
        const limit = effectiveBudgets.find((b) => b.category === c.id)?.amount ?? 0
        const used = byCategory[c.id] ?? 0
        const over = limit > 0 && used > limit
        return (
          <div className="li" key={c.id}>
            <span className="name">{c.name}</span>
            <span className={`muted ${over ? 'bad' : ''}`} style={{ fontSize: '0.72rem' }}>
              {formatRM(used)}
              {limit > 0 ? ` / ${formatRM(limit)}` : ''}
            </span>
            <input
              type="number"
              min="0"
              inputMode="decimal"
              value={budgetFor(c.id)}
              onChange={(e) => setBudgetEdits({ ...budgetEdits, [c.id]: e.target.value })}
              onBlur={() => saveBudget(c.id)}
              placeholder="0.00"
            />
          </div>
        )
      })}

      <div className="inline" style={{ justifyContent: 'space-between', marginTop: 18 }}>
        <div className="micro">Bil bulan ini</div>
        <button className="btn-ghost" onClick={() => setBillOpen(!billOpen)}>
          {billOpen ? 'Tutup' : '+ Bil'}
        </button>
      </div>

      {billOpen && (
        <div className="card">
          <div className="stack">
            <label className="label">
              Nama bil
              <input value={billName} onChange={(e) => setBillName(e.target.value)} placeholder="Internet" />
            </label>
            <label className="label">
              Jumlah (RM)
              <input
                type="number"
                min="0"
                inputMode="decimal"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="120.00"
              />
            </label>
            <label className="label">
              Hari bayar
              <input
                type="number"
                min="1"
                max="31"
                value={billDay}
                onChange={(e) => setBillDay(e.target.value)}
              />
            </label>
            <button className="btn-primary" onClick={addBill} disabled={!billName.trim()}>
              Simpan bil
            </button>
          </div>
        </div>
      )}

      {data.bills.length === 0 && !billOpen && <p className="muted">Belum ada bil tetap.</p>}
      {data.bills.map((bill) => (
        <div className="li" key={bill.id}>
          <label className="inline" style={{ gap: 10, flex: 1 }}>
            <input
              type="checkbox"
              aria-label={`Tandakan ${bill.name} sudah dibayar`}
              checked={paidIds.has(bill.id)}
              onChange={() =>
                dispatch({ type: 'toggleBillPaid', billId: bill.id, month })
              }
            />
            <span className="name">
              {bill.name}
              <span className="muted" style={{ fontSize: '0.72rem' }}> · hari {bill.dueDay}</span>
            </span>
          </label>
          <span className={`amt ${paidIds.has(bill.id) ? 'muted' : ''}`}>{formatRM(bill.amount)}</span>
          <button
            className="btn-ghost"
            aria-label={`Buang bil ${bill.name}`}
            onClick={() => dispatch({ type: 'removeBill', id: bill.id })}
          >
            ×
          </button>
        </div>
      ))}
      {data.bills.length > 0 && (
        <p className="muted">
          Belum bayar: {formatRM(bills.unpaid)} daripada {formatRM(bills.total)}
        </p>
      )}

      <div className="section-title">Pelepasan cukai {month.slice(0, 4)}</div>
      <div className="card">
        <div className="micro">Jumlah terkumpul</div>
        <div className="num" style={{ fontSize: '1.4rem' }}>
          {formatRM(reliefTotal)}
        </div>
        {reliefs.map((reliefRow) => (
          <div className="li" key={reliefRow.id}>
            <span className="name muted">{reliefRow.name}</span>
            <span className="amt">
              {formatRM(reliefRow.spent)} / {formatRM(reliefRow.cap)}
            </span>
          </div>
        ))}
        <p className="muted" style={{ marginBottom: 0 }}>
          Had ikut senarai LHDN biasa. Sahkan sebelum e-Filing.
        </p>
      </div>
    </>
  )
}

function reliefName(id: string): string {
  return RELIEFS.find((r) => r.id === id)?.name ?? id
}
