import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { useHarta } from '../data/store'
import type { Transaction } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { dateOf, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { formatRM } from '../lib/money'
import { isOutsideRect } from '../lib/dialog'
import { Button } from './ui'

type Tab = 'Expense' | 'Income' | 'Investment'

const TAB_LABEL: Record<Tab, string> = { Expense: 'Belanja', Income: 'Pendapatan', Investment: 'Pelaburan' }

export default function QuickRecord({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, dispatch } = useHarta()
  const [tab, setTab] = useState<Tab>('Expense')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [accountId, setAccountId] = useState('')
  const [touched, setTouched] = useState<{ amount?: boolean; account?: boolean }>({})
  const [shakeField, setShakeField] = useState<'amount' | 'account' | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const shakeTimer = useRef<number | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => () => {
    if (shakeTimer.current !== null) window.clearTimeout(shakeTimer.current)
  }, [])

  const parsedAmount = parseAmount(amount)
  const activeAccounts = data.accounts.filter((a) => a.archivedAt === null)
  const hasActiveAccount = activeAccounts.some((a) => a.id === accountId)
  const canSave =
    parsedAmount !== null &&
    (accountId === '' || hasActiveAccount) &&
    (tab !== 'Investment' || hasActiveAccount)

  function attemptSubmit(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || canSave) return
    event.preventDefault()
    setTouched({ amount: true, account: true })
    const invalid = parsedAmount === null ? 'amount' : 'account'
    setShakeField(invalid)
    if (shakeTimer.current !== null) window.clearTimeout(shakeTimer.current)
    shakeTimer.current = window.setTimeout(() => setShakeField(null), 400)
  }

  function save() {
    const value = parseAmount(amount)
    if (value === null) return
    if (accountId !== '' && !hasActiveAccount) return
    if (tab === 'Investment') {
      if (!hasActiveAccount) return
      const month = lastUpdated(data) ?? monthOf(new Date())
      const savedBalance = data.balances.find(
        (b) => b.accountId === accountId && b.month === month,
      )
      const contribution = savedBalance?.contribution
      const withdrawal = savedBalance?.withdrawal
      dispatch({ type: 'setBalance', accountId, month, amount: value, contribution, withdrawal })
    } else {
      const transaction: Transaction = {
        id: crypto.randomUUID(),
        date: dateOf(new Date()),
        kind: tab === 'Income' ? 'income' : 'expense',
        amount: value,
        accountId: accountId === '' ? null : accountId,
        toAccountId: null,
        category: tab === 'Expense' ? 'lain' : null,
        note: note.trim(),
        relief: null,
      }
      dispatch({ type: 'addTransaction', transaction })
    }
    setAmount('')
    setNote('')
    setTouched({})
    setShakeField(null)
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      data-state={open ? 'open' : 'closed'}
      aria-labelledby="quick-record-title"
      aria-describedby="quick-record-description"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (isOutsideRect(event, event.currentTarget.getBoundingClientRect())) onClose()
      }}
      className="harta-quick-record fixed inset-y-0 right-0 left-auto m-0 open:flex h-[100dvh] max-h-[100dvh] w-full max-w-sm flex-col overflow-hidden border-0 border-l border-[var(--line)] bg-[var(--panel)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--text)] shadow-xl backdrop:bg-black/60 sm:p-5 sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
    >
      <p id="quick-record-description" className="sr-only">
        Rekod pantas untuk transaksi atau baki pelaburan.
      </p>
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <h2 id="quick-record-title" className="text-lg font-semibold">Rekod Pantas</h2>
        <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-11 w-11 items-center justify-center rounded hover:bg-[var(--panel-raised)]">
          <X size={18} />
        </button>
      </div>
      <div className="mb-4 flex shrink-0 flex-wrap gap-2">
        {(['Expense', 'Income', 'Investment'] as Tab[]).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`ui-button ui-button-sm ${tab === t ? 'ui-button-primary' : 'ui-button-secondary'}`}>
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="space-y-3">
        <div className="block text-sm">
          <label className="block">
            <span className="block">Jumlah (RM)</span>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => setTouched((current) => ({ ...current, amount: true }))}
              onKeyDown={attemptSubmit}
              className={`ui-control mt-2 w-full border border-[var(--line)] bg-[var(--panel)] ${shakeField === 'amount' ? 'harta-shake' : ''}`}
            />
          </label>
          {touched.amount && parsedAmount === null && (
            <span role="alert" className="mt-1 block text-xs text-[var(--danger)]">Masukkan jumlah yang betul</span>
          )}
        </div>
        {tab !== 'Investment' && (
          <label className="block text-sm">
            Nota
            <input value={note} onChange={(e) => setNote(e.target.value)} className="ui-control mt-2 w-full border border-[var(--line)] bg-[var(--panel)]" />
          </label>
        )}
        <div className="block text-sm">
          <label className="block">
            Akaun
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              onBlur={() => setTouched((current) => ({ ...current, account: true }))}
              className={`ui-control mt-2 w-full border border-[var(--line)] bg-[var(--panel)] ${shakeField === 'account' ? 'harta-shake' : ''}`}
            >
              <option value="">Tanpa akaun</option>
              {activeAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>
          {touched.account && tab === 'Investment' && !hasActiveAccount && (
            <span role="alert" className="mt-1 block text-xs text-[var(--danger)]">Pilih akaun aktif</span>
          )}
        </div>
        {tab === 'Investment' && (
          <p className="rounded bg-amber-500/10 p-3 text-xs leading-5 text-amber-300">
            Ini menggantikan baki akaun bulan itu, bukan menambah. Semak sebelum simpan.
          </p>
        )}
        </div>
      </div>
      <div className="quick-record-footer mt-3 shrink-0 border-t border-[var(--line)] pt-3">
        <Button onClick={save} disabled={!canSave} className="w-full">
          Simpan <span data-money>{tab === 'Investment' && parsedAmount !== null ? formatRM(parsedAmount) : ''}</span>
        </Button>
      </div>
    </dialog>
  )
}

