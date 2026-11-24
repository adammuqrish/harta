import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useHarta } from '../data/store'
import type { Transaction } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { dateOf, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { formatRM } from '../lib/money'

type Tab = 'Expense' | 'Income' | 'Investment'

export default function QuickRecord({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, dispatch } = useHarta()
  const [tab, setTab] = useState<Tab>('Expense')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [accountId, setAccountId] = useState('')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function save() {
    const value = parseAmount(amount)
    if (value === null) return
    if (tab === 'Investment') {
      if (accountId === '') return
      const month = lastUpdated(data) ?? monthOf(new Date())
      const contribution = data.balances.find(
        (b) => b.accountId === accountId && b.month === month,
      )?.contribution
      dispatch({ type: 'setBalance', accountId, month, amount: value, contribution })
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
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside className="h-full w-full max-w-sm bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quick Record</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded p-1 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="mb-4 flex gap-1">
          {(['Expense', 'Income', 'Investment'] as Tab[]).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`rounded px-3 py-1 text-sm ${tab === t ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <label className="block text-sm">
            Jumlah (RM)
            <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-3 py-2" />
          </label>
          {tab !== 'Investment' && (
            <label className="block text-sm">
              Nota
              <input value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-3 py-2" />
            </label>
          )}
          <label className="block text-sm">
            Akaun
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-3 py-2">
              <option value="">Tanpa akaun</option>
              {data.accounts.filter((a) => a.archivedAt === null).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>
          {tab === 'Investment' && (
            <p className="rounded bg-amber-50 p-2 text-xs text-amber-700">
              Ini menggantikan baki akaun bulan itu, bukan menambah. Semak sebelum simpan.
            </p>
          )}
          <button type="button" onClick={save} className="w-full rounded bg-emerald-500 px-4 py-2 font-medium text-white hover:bg-emerald-600">
            Simpan {tab === 'Investment' ? formatRM(parseAmount(amount) ?? 0) : ''}
          </button>
        </div>
      </aside>
    </div>
  )
}
