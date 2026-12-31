import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import { Bar as ChartBar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { useHarta } from '../data/store'
import type { Bill } from '../data/types'
import { EXPENSE_CATEGORIES } from '../data/labels'
import { formatMonth, lastNMonths, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import {
  billTotals,
  carriedBudgets,
  monthlyBudgetTotal,
  reliefTotals,
  spendTrend,
  spentByCategory,
  spentInMonth,
} from '../lib/budget'
import { Bar, Empty, Button, IconButton, Money, MonthStep, PageTitle, Card, Divider, Section } from '../components/ui'
import { Input, MoneyInput, Switch } from '../components/form-controls'

// Slices need distinct fills; the legend names every slice.
const TREND_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

export default function Budget() {
  const { data, dispatch } = useHarta()
  const [searchParams, setSearchParams] = useSearchParams()
  const askedMonth = searchParams.get('month')
  const month = askedMonth !== null && /^\d{4}-\d{2}$/.test(askedMonth) ? askedMonth : monthOf(new Date())
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})
  const [billOpen, setBillOpen] = useState(false)
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')

  const effective = carriedBudgets(data.budgets, month)
  const total = monthlyBudgetTotal(effective, month)
  const spent = spentInMonth(data.transactions, month)
  const byCategory = spentByCategory(data.transactions, month)
  const trend = spendTrend(data.transactions, lastNMonths(month, 6))
  const bills = billTotals(data.bills, data.billPayments, month)
  const reliefs = reliefTotals(data.transactions, month.slice(0, 4))
  const reliefTotal = reliefs.reduce((sum, r) => sum + r.spent, 0)
  const paidIds = new Set(data.billPayments.filter((p) => p.month === month).map((p) => p.billId))
  const billDayNumber = Number(billDay)
  const canAddBill =
    billName.trim() !== '' &&
    parseAmount(billAmount) !== null &&
    Number.isInteger(billDayNumber) &&
    billDayNumber >= 1 &&
    billDayNumber <= 31

  function changeMonth(next: string) {
    if (next === '') return
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      if (next === monthOf(new Date())) params.delete('month')
      else params.set('month', next)
      return params
    })
  }

  function budgetFor(categoryId: string): string {
    const edit = budgetEdits[categoryId]
    if (edit !== undefined) return edit
    const existing = effective.find((b) => b.category === categoryId)
    return existing === undefined ? '' : String(existing.amount)
  }

  function saveBudget(categoryId: string) {
    const edit = budgetEdits[categoryId]
    if (edit === undefined) return
    setBudgetEdits((current) => {
      const next = { ...current }
      delete next[categoryId]
      return next
    })
    if (edit.trim() === '') {
      const hasRow = data.budgets.some((b) => b.month === month && b.category === categoryId)
      if (hasRow) dispatch({ type: 'clearBudget', month, category: categoryId })
      else dispatch({ type: 'setBudget', month, category: categoryId, amount: 0 })
      return
    }
    const value = parseAmount(edit)
    if (value === null) return
    dispatch({ type: 'setBudget', month, category: categoryId, amount: value })
  }

  function removeBill(bill: Bill) {
    const paidMonths = data.billPayments.filter((p) => p.billId === bill.id).map((p) => p.month)
    dispatch({ type: 'removeBill', id: bill.id })
    toast('Bil dibuang', {
      action: {
        label: 'Batal',
        onClick: () => {
          dispatch({ type: 'addBill', bill })
          for (const paidMonth of paidMonths) dispatch({ type: 'toggleBillPaid', billId: bill.id, month: paidMonth })
        },
      },
      duration: 15000,
    })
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

  return (
    <>
      <PageTitle title="Bajet & bil" />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-[var(--text)]"><span>Bulan</span>
          <Input type="month" aria-label="Bulan" value={month} onChange={(e) => changeMonth(e.target.value)} className="w-[var(--date-width)] max-w-full" />
        </label>
        <MonthStep month={month} onChange={changeMonth} />
      </div>

      <Card className="mb-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--muted)]">Had bulan ini</span>
          {total === 0 ? (
            <span className="text-sm font-normal text-[var(--muted)]">Belum ada had</span>
          ) : (
            <Money value={total} className="text-3xl font-semibold" />
          )}
        </div>
        <p className="text-sm text-[var(--text)]" data-money>Dah belanja {formatRM(spent)}.</p>
        <Divider />
        <div className="mt-3 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
          {EXPENSE_CATEGORIES.map((c) => {
            const limit = effective.find((b) => b.category === c.id)?.amount ?? 0
            const used = byCategory[c.id] ?? 0
            return (
              <div key={c.id}>
                <div className="mb-1 grid min-w-0 grid-cols-1 items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto_7rem]">
                  <label htmlFor={`budget-${c.id}`} className="truncate text-sm">{c.name}</label>
                  <span className="whitespace-nowrap tabular-nums text-xs">
                    <Money value={used} />{limit > 0 ? ` / ${formatRM(limit)}` : ''}
                  </span>
                  <MoneyInput
                    id={`budget-${c.id}`}
                    value={budgetFor(c.id)}
                    onChange={(v) => setBudgetEdits({ ...budgetEdits, [c.id]: v })}
                    onBlur={() => saveBudget(c.id)}
                    placeholder="had"
                    aria-label={`Had ${c.name}`}
                    className="w-28 max-w-[7rem] border-[var(--muted)]"
                  />
                </div>
                {limit > 0 && <Bar value={used} max={limit} label={c.name} />}
              </div>
            )
          })}
        </div>
      </Card>

      <Section title="Aliran belanja 6 bulan">
        <Card>
          {trend.series.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada belanja dalam 6 bulan ini.</p>
          ) : (
            <>
              <div className="h-[180px] min-w-0" role="img" aria-label={`Aliran belanja mengikut kategori untuk ${formatMonth(lastNMonths(month, 6)[0])} hingga ${formatMonth(month)}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend.rows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} interval={0} />
                    <YAxis hide />
                    <Tooltip
                      cursor={false}
                      formatter={(value) => formatRM(Number(value))}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullMonth ?? ''}
                      contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, fontSize: 12 }}
                      itemStyle={{ color: 'var(--text)' }}
                      labelStyle={{ color: 'var(--muted)' }}
                    />
                    {trend.series.map((s, index) => (
                      <ChartBar key={s.id} dataKey={s.id} name={s.name} stackId="spend" fill={TREND_COLORS[index]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {trend.series.map((s, index) => (
                  <span key={s.id} className="flex min-w-0 items-center gap-1 text-xs text-[var(--muted)]">
                    <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-sm" style={{ background: TREND_COLORS[index] }} />
                    {s.name}
                  </span>
                ))}
              </div>
            </>
          )}
        </Card>
      </Section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Section
        title="Bil bulan ini"
        action={
          <Button size="sm" tone="secondary" onClick={() => setBillOpen(!billOpen)}>
            {billOpen ? <X size={16} /> : <Plus size={16} />} {billOpen ? 'Tutup' : 'Bil'}
          </Button>
        }
      >
        {billOpen && (
          <Card className="mb-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <label className="text-sm text-[var(--text)]">Nama bil
                <Input value={billName} onChange={(e) => setBillName(e.target.value)} placeholder="Internet" className="mt-2" />
              </label>
              <label className="text-sm text-[var(--text)]">Jumlah (RM)
                <MoneyInput value={billAmount} onChange={setBillAmount} placeholder="120.00" className="mt-2" />
              </label>
              <label className="text-sm text-[var(--text)]">Hari bayar
                <Input type="number" min="1" max="31" value={billDay} onChange={(e) => setBillDay(e.target.value)} className="mt-2" />
              </label>
            </div>
            <div className="mt-3"><Button onClick={addBill} disabled={!canAddBill}>Simpan bil</Button></div>
          </Card>
        )}

        <Card>
          {data.bills.length === 0 ? (
            <Empty>Belum ada bil tetap.</Empty>
          ) : (
            data.bills.map((bill, index) => (
              <div key={bill.id}>
                {index > 0 && <Divider />}
                <div className="-mx-2 flex flex-wrap items-center gap-3 rounded-lg px-2 py-2 hover:bg-[var(--panel-raised)]">
                  <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 break-words text-sm">
                    <Switch
                      aria-label={`Tandakan ${bill.name} sudah dibayar`}
                      checked={paidIds.has(bill.id)}
                      onCheckedChange={() => dispatch({ type: 'toggleBillPaid', billId: bill.id, month })}
                    />
                    <span>{bill.name}</span>
                    <span className="text-xs text-[var(--muted)]">hari {bill.dueDay}</span>
                  </div>
                  <Money value={bill.amount} className={paidIds.has(bill.id) ? 'text-[var(--muted)]' : ''} />
                  <IconButton aria-label={`Buang bil ${bill.name}`} onClick={() => removeBill(bill)} className="hover:bg-[var(--panel-raised)]">
                    <X size={14} />
                  </IconButton>
                </div>
              </div>
            ))
          )}
          {data.bills.length > 0 && (
            <p className="mt-3 text-sm text-[var(--muted)]" data-money>Belum bayar {formatRM(bills.unpaid)} daripada {formatRM(bills.total)}.</p>
          )}
        </Card>
      </Section>

      <Section title={`Pelepasan cukai ${month.slice(0, 4)}`}>
        <Card>
          <div className="mb-2 flex flex-wrap justify-between gap-2">
            <span className="min-w-0 break-words text-sm font-medium text-[var(--muted)]">Jumlah terkumpul</span>
            <span className="min-w-0 break-words font-semibold"><Money value={reliefTotal} /></span>
          </div>
          {reliefs.map((row, index) => (
            <div key={row.id}>
              {index > 0 && <Divider />}
              <div className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words text-[var(--text)]">{row.name}</span>
                <span className="min-w-0 break-words tabular-nums"><Money value={row.spent} /> / {formatRM(row.cap)}</span>
              </div>
            </div>
          ))}
          <p className="mt-2 text-xs text-[var(--muted)]">Had ikut senarai LHDN biasa. Sahkan sebelum e-Filing.</p>
        </Card>
      </Section>
      </div>
    </>
  )
}
