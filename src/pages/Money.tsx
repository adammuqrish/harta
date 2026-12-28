import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { toast } from 'sonner'
import { Select } from '../components/form-controls'
import { Input, MoneyInput } from '../components/form-controls'

import { Link, useSearchParams } from 'react-router-dom'
import { Check, Pencil, Plus, X } from 'lucide-react'
import { useHarta } from '../data/store'
import type { Transaction, TransactionKind } from '../data/types'
import { EXPENSE_CATEGORIES, KIND_LABEL, RELIEFS } from '../data/labels'
import { dateOf, monthOf } from '../lib/months'
import { parseAmount } from '../lib/amounts'
import { incomeInMonth, savingsRate, spentInMonth } from '../lib/budget'
import { isBillTransaction } from '../lib/bills'
import { Empty, Button, IconButton, Money as MoneyValue, MonthStep, PageTitle, Card, Badge, SearchInput } from '../components/ui'
import { Dialog } from '../components/dialog'
import { filterTransactions } from '../lib/transaction-search'

const CATEGORY_NAME: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c.name]),
)

export default function Money() {
  const { data, dispatch } = useHarta()
  const [searchParams, setSearchParams] = useSearchParams()
  const askedMonth = searchParams.get('month')
  const month = askedMonth !== null && /^\d{4}-\d{2}$/.test(askedMonth) ? askedMonth : monthOf(new Date())
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<TransactionKind>('expense')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [category, setCategory] = useState('makan')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateOf(new Date()))
  const [relief, setRelief] = useState('none')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [touched, setTouched] = useState<{ amount?: boolean; date?: boolean }>({})
  const [shakeField, setShakeField] = useState<'amount' | 'date' | null>(null)
  const timers = useRef<number[]>([])
  const savedTimer = useRef<number | null>(null)
  const removing = useRef<string | null>(null)

  useEffect(() => () => {
    for (const id of timers.current) window.clearTimeout(id)
  }, [])

  function schedule(ms: number, fn: () => void): number {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
    return id
  }

  const spendable = data.accounts.filter((a) => a.archivedAt === null)
  const nameOf = (id: string | null) =>
    id === null ? 'Tanpa akaun' : (data.accounts.find((a) => a.id === id)?.name ?? 'Tanpa akaun')

  const monthTransactions = data.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const spent = spentInMonth(data.transactions, month)
  const income = incomeInMonth(data.transactions, month)
  const rate = savingsRate(income, spent)

  const filtered = filterTransactions(monthTransactions, query, nameOf)

  function changeMonth(next: string) {
    if (next === '') return
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      if (next === monthOf(new Date())) params.delete('month')
      else params.set('month', next)
      return params
    })
  }

  function resetForm() {
    setKind('expense')
    setAccountId('')
    setAmount('')
    setCategory('makan')
    setNote('')
    setDate(dateOf(new Date()))
    setRelief('none')
    setEditingId(null)
    setTouched({})
    setShakeField(null)
    setSavedFlash(false)
  }

  function closeForm() {
    if (savedTimer.current !== null) {
      window.clearTimeout(savedTimer.current)
      savedTimer.current = null
    }
    resetForm()
    setOpen(false)
  }

  function editTransaction(transaction: Transaction) {
    setKind(transaction.kind)
    setAccountId(transaction.accountId ?? '')
    setAmount(String(transaction.amount))
    setDate(transaction.date)
    setCategory(transaction.category ?? 'makan')
    setNote(transaction.note)
    setRelief(transaction.relief ?? 'none')
    setEditingId(transaction.id)
    setOpen(true)
  }

  function saveTransaction() {
    const value = parseAmount(amount)
    if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return

    const transaction: Transaction = {
      id: editingId ?? crypto.randomUUID(),
      date,
      kind,
      amount: value,
      accountId: accountId === '' ? null : accountId,
      toAccountId: null,
      category: kind === 'expense' ? category : null,
      note: note.trim(),
      relief: kind === 'expense' && relief !== 'none' ? relief : null,
    }
    dispatch({ type: editingId === null ? 'addTransaction' : 'updateTransaction', transaction })
    setSavedFlash(true)
    savedTimer.current = schedule(500, () => {
      savedTimer.current = null
      closeForm()
    })
  }

  const amountValid = parseAmount(amount) !== null
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date)
  const canSave = amountValid && dateValid

  function attemptSubmit(event: KeyboardEvent) {
    if (event.key !== 'Enter' || canSave || savedFlash) return
    event.preventDefault()
    setTouched({ amount: true, date: true })
    const invalid = !amountValid ? 'amount' : 'date'
    setShakeField(invalid)
    schedule(400, () => setShakeField((current) => (current === invalid ? null : current)))
  }

  function removeTransaction(transaction: Transaction) {
    if (removing.current === transaction.id) return
    removing.current = transaction.id
    setRemovingId(transaction.id)
    schedule(220, () => {
      dispatch({ type: 'removeTransaction', id: transaction.id })
      toast('Rekod dibuang', {
        action: {
          label: 'Batal',
          onClick: () => dispatch({ type: 'addTransaction', transaction }),
        },
        duration: 15000,
      })
      removing.current = null
      setRemovingId((current) => (current === transaction.id ? null : current))
    })
  }

  return (
    <>
      <PageTitle title="Belanja" />

      <Card className="mb-4">
        <div className="text-sm font-medium text-[var(--muted)]">Belanja bulan ini</div>
        <div className="mt-1 text-3xl font-semibold text-[var(--danger)]">
          <MoneyValue value={spent} />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-[var(--text)]">
          <span>Masuk <MoneyValue value={income} /></span>
          <span className={income - spent < 0 ? 'text-[var(--danger)]' : 'text-[var(--accent)]'}>
            Tinggal <MoneyValue value={income - spent} />
          </span>
        </div>
        {rate !== null && (
          <Badge tone={rate < 0 ? 'danger' : 'success'} className="mt-3">
            {(rate * 100).toFixed(1)}% disimpan
          </Badge>
        )}
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="inline-flex min-w-0 flex-1 items-center gap-2 text-sm text-[var(--text)]">Bulan
          <Input
            type="month"
            aria-label="Bulan"
            value={month}
            onChange={(e) => changeMonth(e.target.value)}
            className="w-[220px] max-w-full"
          />
          <MonthStep month={month} onChange={changeMonth} />
        </label>
        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
          <Link to="/bajet" className="ui-button ui-button-secondary">
            Bajet &amp; bil
          </Link>
          <Button size="md" onClick={() => (open ? closeForm() : setOpen(true))}>
            {open ? <X size={16} /> : <Plus size={16} />} {open ? 'Tutup' : 'Tambah'}
          </Button>
        </div>
      </div>

      <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && closeForm()}>
      {open && (
        <Dialog.Content className="!max-w-[640px]">
          <div className="mb-3 flex items-center justify-between gap-2 text-sm font-medium text-[var(--text)]">
            <span className="flex items-center gap-2">
              <Pencil size={16} /> <Dialog.Title className="!text-sm !font-medium">{editingId === null ? 'Rekod baru' : 'Ubah rekod'}</Dialog.Title>
            </span>
            <IconButton aria-label="Tutup" onClick={closeForm} className="hover:bg-[var(--panel-raised)]">
              <X size={16} />
            </IconButton>
          </div>
          <Dialog.Description className="sr-only">Rekod transaksi belanja atau pendapatan.</Dialog.Description>
          <div className="transaction-form grid grid-cols-1 gap-3 md:grid-cols-2" onKeyDown={attemptSubmit}>
            <label className="text-sm text-[var(--text)]">
              Jenis
              <Select.Root value={kind} onValueChange={(v) => setKind(v as TransactionKind)}>
                <Select.Trigger className="mt-2 w-full" />
                <Select.Content>
                  <Select.Item value="expense">Keluar (belanja)</Select.Item>
                  <Select.Item value="income">Masuk (duit diterima)</Select.Item>
                </Select.Content>
              </Select.Root>
            </label>
            <label className="text-sm text-[var(--text)]">
              Akaun (pilihan)
              <Select.Root
                value={accountId === '' ? 'none' : accountId}
                onValueChange={(v) => setAccountId(v === 'none' ? '' : v)}
              >
                <Select.Trigger className="mt-2 w-full" />
                <Select.Content>
                  <Select.Item value="none">Tiada akaun</Select.Item>
                  {spendable.map((account) => (
                    <Select.Item key={account.id} value={account.id}>{account.name}</Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </label>
            <div className="flex flex-col">
              <label className="text-sm text-[var(--text)]">
                Jumlah (RM)
                <MoneyInput
                  value={amount}
                  onChange={setAmount}
                  onBlur={() => setTouched((current) => ({ ...current, amount: true }))}
                  placeholder="0.00"
                  className={`mt-2 w-full ${shakeField === 'amount' ? 'harta-shake' : ''}`}
                />
              </label>
              {touched.amount && !amountValid && (
                <span role="alert" className="mt-1 text-xs text-[var(--danger)]">Masukkan jumlah yang betul</span>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-sm text-[var(--text)]">
                Tarikh
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  onBlur={() => setTouched((current) => ({ ...current, date: true }))}
                  className={`mt-2 w-full ${shakeField === 'date' ? 'harta-shake' : ''}`}
                />
              </label>
              {touched.date && !dateValid && (
                <span role="alert" className="mt-1 text-xs text-[var(--danger)]">Pilih tarikh</span>
              )}
            </div>
            {kind === 'expense' && (
              <>
                <label className="text-sm text-[var(--text)]">
                  Kategori
                  <Select.Root value={category} onValueChange={setCategory}>
                    <Select.Trigger className="mt-2 w-full" />
                    <Select.Content>
                      {EXPENSE_CATEGORIES.map((c) => <Select.Item key={c.id} value={c.id}>{c.name}</Select.Item>)}
                    </Select.Content>
                  </Select.Root>
                </label>
                <label className="text-sm text-[var(--text)]">
                  Pelepasan cukai (pilihan)
                  <Select.Root value={relief} onValueChange={setRelief}>
                    <Select.Trigger className="mt-2 w-full" />
                    <Select.Content>
                      <Select.Item value="none">Tiada</Select.Item>
                      {RELIEFS.map((r) => <Select.Item key={r.id} value={r.id}>{r.name}</Select.Item>)}
                    </Select.Content>
                  </Select.Root>
                </label>
              </>
            )}
            <label className="text-sm text-[var(--text)] md:col-span-2">
              Nota
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nasi lemak" className="mt-2 w-full" />
            </label>
          </div>
          <div className="transaction-form-footer mt-3 flex justify-end">
            <Button onClick={saveTransaction} disabled={!canSave || savedFlash}>
              {savedFlash ? (
                <>
                  <Check size={16} aria-hidden="true" /> Disimpan
                </>
              ) : editingId === null ? (
                'Simpan'
              ) : (
                'Simpan perubahan'
              )}
            </Button>
          </div>
        </Dialog.Content>
      )}
      </Dialog.Root>

      <Card>
        <SearchInput
          wrapperClassName="mb-3"
          iconClassName="shrink-0 text-[var(--muted)]"
          id="money-transaction-search"
          aria-label="Cari transaksi"
          data-compact-input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari"
        />
        {filtered.length === 0 ? (
          <Empty>Belum ada rekod bulan ini.</Empty>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {filtered.map((transaction) => {
                return (
                  <tr key={transaction.id} className={removingId === transaction.id ? 'money-row-removing' : undefined}>
                    <td className="min-w-0 py-3 pr-0">
                      <Badge
                        tone={
                          transaction.kind === 'income'
                            ? 'success'
                            : transaction.kind === 'expense'
                              ? 'danger'
                              : 'info'
                        }
                      >
                        {KIND_LABEL[transaction.kind]}
                      </Badge>
                    </td>
                    <td className="min-w-0 w-full py-3 pl-3">
                      <div data-money className="truncate font-medium">
                        {transaction.note || (transaction.category ? CATEGORY_NAME[transaction.category] : '') || KIND_LABEL[transaction.kind]}
                      </div>
                      <div className="flex flex-wrap gap-x-3 text-xs text-[var(--muted)]">
                        <span>{transaction.date.slice(8, 10)}/{transaction.date.slice(5, 7)}</span>
                        <span>
                          {transaction.kind === 'transfer'
                            ? `${nameOf(transaction.accountId)} → ${nameOf(transaction.toAccountId)}`
                            : nameOf(transaction.accountId)}
                        </span>
                      </div>
                    </td>
                    <td className="min-w-0 w-px whitespace-nowrap py-3 text-right font-medium">
                      <MoneyValue
                        value={transaction.kind === 'expense' ? -transaction.amount : transaction.amount}
                        className={transaction.kind === 'income' ? 'text-[var(--accent)]' : transaction.kind === 'expense' ? 'text-[var(--danger)]' : ''}
                      />
                    </td>
                    <td className="py-3 pl-2 text-right whitespace-nowrap">
                      <div className="flex flex-nowrap items-center justify-end gap-1">
                        {!isBillTransaction(transaction.id) && transaction.kind !== 'transfer' && (
                          <IconButton
                            aria-label={`Ubah ${transaction.note || KIND_LABEL[transaction.kind]}`}
                            onClick={() => editTransaction(transaction)}
                            className="hover:bg-[var(--panel-raised)]"
                          >
                            <Pencil size={14} />
                          </IconButton>
                        )}
                        {!isBillTransaction(transaction.id) && (
                          <IconButton
                            aria-label={`Buang ${transaction.note || KIND_LABEL[transaction.kind]}`}
                            onClick={() => removeTransaction(transaction)}
                            className="hover:bg-[var(--panel-raised)]"
                          >
                            <X size={14} />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}


