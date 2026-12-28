import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { useHarta } from '../data/store'
import type { Transaction } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { dateOf, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { formatRM } from '../lib/money'
import { Alert, Button, IconButton, Tabs } from './ui'
import { MoneyInput, Select } from './form-controls'
import { Dialog } from './dialog'

type Tab = 'Expense' | 'Income' | 'Investment'

const TAB_ITEMS: { value: Tab; label: string }[] = [
  { value: 'Expense', label: 'Belanja' },
  { value: 'Income', label: 'Pendapatan' },
  { value: 'Investment', label: 'Pelaburan' },
]

export default function QuickRecord({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, dispatch } = useHarta()
  const [tab, setTab] = useState<Tab>('Expense')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [accountId, setAccountId] = useState('')
  const [touched, setTouched] = useState<{ amount?: boolean; account?: boolean }>({})
  const [shakeField, setShakeField] = useState<'amount' | 'account' | null>(null)
  const shakeTimer = useRef<number | null>(null)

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
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Content
        className="harta-quick-record !fixed !inset-y-0 !right-0 !left-auto !top-0 !m-0 !flex h-[100dvh] max-h-[100dvh] w-full !max-w-sm flex-col !translate-x-0 !translate-y-0 overflow-hidden !rounded-none !border-0 !border-l !border-[var(--line)] !bg-[var(--panel)] !p-4 !pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--text)] shadow-xl sm:!p-5 sm:!pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <Dialog.Description className="sr-only">
          Rekod pantas untuk transaksi atau baki pelaburan.
        </Dialog.Description>
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <Dialog.Title className="text-lg font-semibold">Rekod Pantas</Dialog.Title>
          <IconButton
            aria-label="Tutup"
            onClick={onClose}
            className="min-h-11 min-w-11 rounded !border-0 hover:bg-[var(--panel-raised)]"
          >
            <X size={18} />
          </IconButton>
        </div>
        <Tabs
          aria-label="Jenis rekod"
          prefix="quick-record"
          panelId="quick-record-form"
          items={TAB_ITEMS}
          value={tab}
          onValueChange={setTab}
          buttonClassName="ui-button ui-button-sm"
          activeClassName="ui-button-primary"
          inactiveClassName="ui-button-secondary"
          className="mb-4 shrink-0"
        />
        <div id="quick-record-form" role="tabpanel" aria-labelledby={`quick-record-tab-${TAB_ITEMS.findIndex((item) => item.value === tab)}`} className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="space-y-3">
          <div className="block text-sm">
            <label className="block">
              <span className="block">Jumlah (RM)</span>
              <MoneyInput
                value={amount}
                onChange={setAmount}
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
              <Select.Root
                value={accountId === '' ? 'none' : accountId}
                onValueChange={(v) => setAccountId(v === 'none' ? '' : v)}
              >
                <Select.Trigger
                  aria-label="Akaun"
                  onBlur={() => setTouched((current) => ({ ...current, account: true }))}
                  className={`ui-control mt-2 w-full border border-[var(--line)] bg-[var(--panel)] ${shakeField === 'account' ? 'harta-shake' : ''}`}
                />
                <Select.Content>
                  <Select.Item value="none">Tanpa akaun</Select.Item>
                  {activeAccounts.map((a) => (
                    <Select.Item key={a.id} value={a.id}>{a.name}</Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </label>
            {touched.account && tab === 'Investment' && !hasActiveAccount && (
              <span role="alert" className="mt-1 block text-xs text-[var(--danger)]">Pilih akaun aktif</span>
            )}
          </div>
          {tab === 'Investment' && (
            <Alert tone="warning" role="status" className="p-3 text-xs leading-5">
              Ini menggantikan baki akaun bulan itu, bukan menambah. Semak sebelum simpan.
            </Alert>
          )}
          </div>
        </div>
        <div className="quick-record-footer mt-3 shrink-0 border-t border-[var(--line)] pt-3">
          <Button onClick={save} disabled={!canSave} className="w-full">
            Simpan <span data-money>{tab === 'Investment' && parsedAmount !== null ? formatRM(parsedAmount) : ''}</span>
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  )
}
