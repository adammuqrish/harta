import { useState } from 'react'
import { toast } from 'sonner'
import { Badge, Select, TextField } from '@radix-ui/themes'
import { CalendarDays, Pencil, Plus, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import type { Transaction, TransactionKind } from '../data/types'
import { EXPENSE_CATEGORIES, RELIEFS } from '../data/labels'
import { dateOf, formatMonth, monthOf } from '../lib/months'
import { parseAmount } from '../lib/amounts'
import { incomeInMonth, savingsRate, spentInMonth } from '../lib/budget'
import { isBillTransaction } from '../lib/bills'
import { Empty, FinButton, Money as MoneyValue, PageHead, Panel } from '../components/fin-ui'

const CATEGORY_NAME: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c.name]),
)

const KIND_LABEL: Record<TransactionKind, string> = {
  income: 'Masuk',
  expense: 'Keluar',
  transfer: 'Pindah',
}

export default function Money() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<TransactionKind>('expense')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [category, setCategory] = useState('makan')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateOf(new Date()))
  const [relief, setRelief] = useState('none')

  const spendable = data.accounts.filter((a) => a.archivedAt === null)
  const nameOf = (id: string | null) =>
    id === null ? 'Tanpa akaun' : (data.accounts.find((a) => a.id === id)?.name ?? 'Tanpa akaun')

  const monthTransactions = data.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const spent = spentInMonth(data.transactions, month)
  const income = incomeInMonth(data.transactions, month)
  const rate = savingsRate(income, spent)

  const q = query.trim().toLowerCase()
  const filtered = q === '' ? monthTransactions : monthTransactions.filter((t) =>
    [t.note, t.category ?? '', t.accountId ?? '', t.toAccountId ?? '', String(t.amount), KIND_LABEL[t.kind]]
      .some((part) => part.toLowerCase().includes(q)),
  )

  function changeMonth(next: string) {
    if (next === '') return
    setMonth(next)
  }

  function saveTransaction() {
    const value = parseAmount(amount)
    if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    if (kind === 'transfer' && (toAccountId === '' || toAccountId === accountId)) return

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      date,
      kind,
      amount: value,
      accountId: accountId === '' ? null : accountId,
      toAccountId: kind === 'transfer' ? toAccountId : null,
      category: kind === 'expense' ? category : null,
      note: note.trim(),
      relief: kind === 'expense' && relief !== 'none' ? relief : null,
    }
    dispatch({ type: 'addTransaction', transaction })
    setAmount('')
    setNote('')
    setRelief('none')
    setOpen(false)
  }

  const canSave =
    parseAmount(amount) !== null &&
    (kind !== 'transfer' || (toAccountId !== '' && toAccountId !== accountId))

  return (
    <>
      <PageHead title="Belanja" note={`Rekod duit masuk dan keluar bulan ${formatMonth(month)}.`} />

      <Panel className="mb-4">
        <div className="text-sm text-slate-500">Belanja bulan ini</div>
        <div className="mt-1 text-3xl font-semibold text-rose-600">
          <MoneyValue value={spent} />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
          <span>Masuk <MoneyValue value={income} /></span>
          <span className={income - spent < 0 ? 'text-rose-600' : 'text-emerald-600'}>
            Tinggal <MoneyValue value={income - spent} />
          </span>
        </div>
        {rate !== null && (
          <Badge color={rate < 0 ? 'red' : 'green'} variant="soft" className="mt-3">
            {(rate * 100).toFixed(1)}% disimpan
          </Badge>
        )}
      </Panel>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextField.Root
          type="month"
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          className="w-[190px]"
        >
          <TextField.Slot><CalendarDays size={14} /></TextField.Slot>
        </TextField.Root>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/bajet" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Bajet &amp; bil
          </Link>
          <FinButton onClick={() => setOpen(!open)}>
            {open ? <X size={16} /> : <Plus size={16} />} {open ? 'Tutup' : 'Tambah'}
          </FinButton>
        </div>
      </div>

      {open && (
        <Panel className="mb-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-600">
            <Pencil size={16} /> Rekod baru
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-600">
              Jenis
              <Select.Root value={kind} onValueChange={(v) => setKind(v as TransactionKind)}>
                <Select.Trigger className="mt-1 w-full" />
                <Select.Content>
                  <Select.Item value="expense">Keluar (belanja)</Select.Item>
                  <Select.Item value="income">Masuk (duit diterima)</Select.Item>
                  <Select.Item value="transfer">Pindah antara akaun</Select.Item>
                </Select.Content>
              </Select.Root>
            </label>
            <label className="text-sm text-slate-600">
              Akaun (pilihan)
              <Select.Root
                value={accountId === '' ? 'none' : accountId}
                onValueChange={(v) => setAccountId(v === 'none' ? '' : v)}
              >
                <Select.Trigger className="mt-1 w-full" />
                <Select.Content>
                  <Select.Item value="none">Tiada akaun</Select.Item>
                  {spendable.map((account) => (
                    <Select.Item key={account.id} value={account.id}>{account.name}</Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </label>
            {kind === 'transfer' && (
              <label className="text-sm text-slate-600">
                Ke akaun
                <Select.Root value={toAccountId} onValueChange={setToAccountId}>
                  <Select.Trigger className="mt-1 w-full" placeholder="Pilih akaun" />
                  <Select.Content>
                    {spendable.filter((a) => a.id !== accountId).map((a) => (
                      <Select.Item key={a.id} value={a.id}>{a.name}</Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </label>
            )}
            <label className="text-sm text-slate-600">
              Jumlah (RM)
              <TextField.Root type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="mt-1" />
            </label>
            <label className="text-sm text-slate-600">
              Tarikh
              <TextField.Root type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
            </label>
            {kind === 'expense' && (
              <>
                <label className="text-sm text-slate-600">
                  Kategori
                  <Select.Root value={category} onValueChange={setCategory}>
                    <Select.Trigger className="mt-1 w-full" />
                    <Select.Content>
                      {EXPENSE_CATEGORIES.map((c) => <Select.Item key={c.id} value={c.id}>{c.name}</Select.Item>)}
                    </Select.Content>
                  </Select.Root>
                </label>
                <label className="text-sm text-slate-600">
                  Pelepasan cukai (pilihan)
                  <Select.Root value={relief} onValueChange={setRelief}>
                    <Select.Trigger className="mt-1 w-full" />
                    <Select.Content>
                      <Select.Item value="none">Tiada</Select.Item>
                      {RELIEFS.map((r) => <Select.Item key={r.id} value={r.id}>{r.name}</Select.Item>)}
                    </Select.Content>
                  </Select.Root>
                </label>
              </>
            )}
            <label className="text-sm text-slate-600 md:col-span-2">
              Nota
              <TextField.Root value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nasi lemak" className="mt-1" />
            </label>
          </div>
          <div className="mt-4">
            <FinButton onClick={saveTransaction} disabled={!canSave}>Simpan</FinButton>
          </div>
        </Panel>
      )}

      <Panel>
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nota, kategori, akaun atau jumlah"
            className="w-full text-sm outline-none"
          />
        </div>
        {filtered.length === 0 ? (
          <Empty>Belum ada rekod bulan ini.</Empty>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {filtered.map((transaction) => {
                const color =
                  transaction.kind === 'income'
                    ? 'bg-emerald-50 text-emerald-700'
                    : transaction.kind === 'expense'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-blue-50 text-blue-700'
                return (
                  <tr key={transaction.id} className="border-t border-slate-100">
                    <td className="py-3 pr-2">
                      <Badge color="gray" variant="soft" className={color}>
                        {KIND_LABEL[transaction.kind]}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <div className="font-medium">
                        {transaction.note || (transaction.category ? CATEGORY_NAME[transaction.category] : '') || KIND_LABEL[transaction.kind]}
                      </div>
                      <div className="text-xs text-slate-500">
                        {transaction.date.slice(8, 10)}/{transaction.date.slice(5, 7)} ·{' '}
                        {transaction.kind === 'transfer'
                          ? `${nameOf(transaction.accountId)} → ${nameOf(transaction.toAccountId)}`
                          : nameOf(transaction.accountId)}
                      </div>
                    </td>
                    <td className="py-3 text-right font-medium">
                      <MoneyValue
                        value={transaction.kind === 'expense' ? -transaction.amount : transaction.amount}
                        className={transaction.kind === 'income' ? 'text-emerald-600' : 'text-rose-600'}
                      />
                    </td>
                    <td className="py-3 pl-2">
                      {!isBillTransaction(transaction.id) && (
                        <button
                          type="button"
                          aria-label={`Buang ${transaction.note || KIND_LABEL[transaction.kind]}`}
                          onClick={() => {
                            dispatch({ type: 'removeTransaction', id: transaction.id })
                            toast('Rekod dibuang', {
                              action: {
                                label: 'Batal',
                                onClick: () => dispatch({ type: 'addTransaction', transaction }),
                              },
                              duration: 15000,
                            })
                          }}
                          className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  )
}
