import { useState } from 'react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Flex,
  Heading,
  Separator,
  Select,
  Text,
  TextField,
} from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { Bill, Transaction, TransactionKind } from '../data/types'
import { EXPENSE_CATEGORIES, RELIEFS } from '../data/labels'
import { dateOf, formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { accountFlow } from '../lib/ledger'
import { cycleRange } from '../lib/cycle'
import {
  billTotals,
  budgetLeft,
  carriedBudgets,
  incomeInRange,
  monthlyBudgetTotal,
  reliefTotals,
  savingsRate,
  spentByCategory,
  spentInRange,
} from '../lib/budget'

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
  const [kind, setKind] = useState<TransactionKind>('expense')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [category, setCategory] = useState('makan')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateOf(new Date()))
  const [relief, setRelief] = useState('none')
  const [billOpen, setBillOpen] = useState(false)
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})

  const spendable = data.accounts.filter((a) => a.archivedAt === null && a.category !== 'debt')
  const cycle = cycleRange(month, data.settings.payDay)
  const nameOf = (id: string | null) =>
    id === null ? 'Tanpa akaun' : (data.accounts.find((a) => a.id === id)?.name ?? 'Tanpa akaun')

  const monthTransactions = data.transactions
    .filter((t) => t.date >= cycle.start && t.date <= cycle.end)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const spent = spentInRange(data.transactions, cycle.start, cycle.end)
  const income = incomeInRange(data.transactions, cycle.start, cycle.end)
  const rate = savingsRate(income, spent)
  const byCategory = spentByCategory(data.transactions, cycle.start, cycle.end)
  const effectiveBudgets = carriedBudgets(data.budgets, month)
  const budgetTotal = monthlyBudgetTotal(effectiveBudgets, month)
  const left = budgetLeft(effectiveBudgets, data.transactions, month, cycle.start, cycle.end)
  const bills = billTotals(data.bills, data.billPayments, month)
  const reliefs = reliefTotals(data.transactions, month.slice(0, 4))
  const reliefTotal = reliefs.reduce((sum, r) => sum + r.spent, 0)
  const accountsWithFlow = spendable
    .map((account) => ({ account, flow: accountFlow(data.transactions, account.id, cycle.start, cycle.end) }))
    .filter((row) => row.flow.masuk > 0 || row.flow.keluar > 0)

  function saveTransaction() {
    const value = parseAmount(amount)
    if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    if (kind !== 'income' && accountId === '') return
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
    const value = parseAmount(edit)
    setBudgetEdits((current) => {
      const next = { ...current }
      delete next[categoryId]
      return next
    })
    if (edit.trim() !== '' && value === null) return
    dispatch({ type: 'setBudget', month, category: categoryId, amount: value ?? 0 })
  }

  const paidIds = new Set(data.billPayments.filter((p) => p.month === month).map((p) => p.billId))
  const disabled =
    parseAmount(amount) === null ||
    (kind !== 'income' && accountId === '') ||
    (kind === 'transfer' && (toAccountId === '' || toAccountId === accountId))

  return (
    <>
      <Heading as="h1" size="5" mb="3">
        Duit
      </Heading>

      <Card className="hero">
        <Text size="1" color="gray" weight="medium" style={{ textTransform: 'uppercase', letterSpacing: '0.14em' }}>
          Boleh belanja lagi
        </Text>
        <Heading size="7" className="num" mt="1">
          {budgetTotal === 0 ? formatRM(0) : formatRM(left)}
        </Heading>
        <Flex gap="3" mt="2" wrap="wrap">
          <Text size="2" color="gray">
            Belanja {formatMonth(month)}: {formatRM(spent)}
          </Text>
          {budgetTotal > 0 && (
            <Text size="2" color="gray">
              Bajet: {formatRM(budgetTotal)}
            </Text>
          )}
        </Flex>
      </Card>

      <Text as="label" size="1" color="gray" style={{ display: 'block', margin: '14px 0' }}>
        Kitaran gaji
        <TextField.Root
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={{ marginTop: 6 }}
        />
        <Text as="span" size="1" color="gray" style={{ display: 'block', marginTop: 4 }}>
          {formatMonth(month)}: {cycle.start} hingga {cycle.end}
        </Text>
      </Text>

      <Flex justify="between" align="center" mb="2">
        <Text size="1" color="gray" weight="medium" style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Transaksi {formatMonth(month)}
        </Text>
        <Button variant="ghost" size="1" onClick={() => setOpen(!open)}>
          {open ? 'Tutup' : '+ Transaksi'}
        </Button>
      </Flex>

      {open && (
        <Card mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="1" color="gray">
              Jenis
              <Select.Root value={kind} onValueChange={(v) => setKind(v as TransactionKind)}>
                <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                <Select.Content>
                  <Select.Item value="income">Masuk (pendapatan)</Select.Item>
                  <Select.Item value="expense">Keluar (belanja)</Select.Item>
                  <Select.Item value="transfer">Pindah antara akaun</Select.Item>
                </Select.Content>
              </Select.Root>
            </Text>

            <Text as="label" size="1" color="gray">
              {kind === 'transfer' ? 'Dari akaun' : kind === 'income' ? 'Masuk ke akaun' : 'Keluar dari akaun'}
              <Select.Root value={accountId} onValueChange={setAccountId}>
                <Select.Trigger
                  style={{ marginTop: 6, width: '100%' }}
                  placeholder={kind === 'income' ? 'Pilih akaun (pilihan)' : 'Pilih akaun'}
                />
                <Select.Content>
                  {spendable.map((account) => (
                    <Select.Item key={account.id} value={account.id}>
                      {account.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Text>

            {kind === 'transfer' && (
              <Text as="label" size="1" color="gray">
                Ke akaun
                <Select.Root value={toAccountId} onValueChange={setToAccountId}>
                  <Select.Trigger style={{ marginTop: 6, width: '100%' }} placeholder="Pilih akaun tujuan" />
                  <Select.Content>
                    {spendable
                      .filter((account) => account.id !== accountId)
                      .map((account) => (
                        <Select.Item key={account.id} value={account.id}>
                          {account.name}
                        </Select.Item>
                      ))}
                  </Select.Content>
                </Select.Root>
              </Text>
            )}

            <Text as="label" size="1" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                style={{ marginTop: 6 }}
              />
            </Text>

            <Text as="label" size="1" color="gray">
              Tarikh
              <TextField.Root
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </Text>

            {kind === 'expense' && (
              <>
                <Text as="label" size="1" color="gray">
                  Kategori
                  <Select.Root value={category} onValueChange={setCategory}>
                    <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                    <Select.Content>
                      {EXPENSE_CATEGORIES.map((c) => (
                        <Select.Item key={c.id} value={c.id}>
                          {c.name}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </Text>
                <Text as="label" size="1" color="gray">
                  Pelepasan cukai (pilihan)
                  <Select.Root value={relief} onValueChange={setRelief}>
                    <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                    <Select.Content>
                      <Select.Item value="none">Tiada</Select.Item>
                      {RELIEFS.map((r) => (
                        <Select.Item key={r.id} value={r.id}>
                          {r.name}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </Text>
              </>
            )}

            <Text as="label" size="1" color="gray">
              Nota
              <TextField.Root
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={kind === 'income' ? 'Elaun' : kind === 'transfer' ? 'Pindah ke GO+' : 'Nasi lemak'}
                style={{ marginTop: 6 }}
              />
            </Text>

            <Button onClick={saveTransaction} disabled={disabled}>
              Simpan transaksi
            </Button>
          </Flex>
        </Card>
      )}

      <Card mb="4">
        {monthTransactions.length === 0 && (
          <Text as="p" size="2" color="gray" m="0">
            Belum ada transaksi bulan ini.
          </Text>
        )}
        {monthTransactions.map((transaction, index) => (
          <div key={transaction.id}>
            {index > 0 && <Separator size="4" />}
            <Flex align="center" gap="3" py="3">
              <Badge
                color={transaction.kind === 'income' ? 'jade' : transaction.kind === 'expense' ? 'amber' : 'blue'}
                variant="soft"
                size="1"
                style={{ width: 66, justifyContent: 'center', flex: 'none' }}
              >
                {KIND_LABEL[transaction.kind]}
              </Badge>
              <Flex direction="column" style={{ flex: 1, minWidth: 0 }}>
                <Text size="2">
                  {transaction.note ||
                    (transaction.category ? CATEGORY_NAME[transaction.category] : '') ||
                    KIND_LABEL[transaction.kind]}
                </Text>
                <Text size="1" color="gray">
                  {transaction.date.slice(8, 10)}/{transaction.date.slice(5, 7)} ·{' '}
                  {transaction.kind === 'transfer'
                    ? `${nameOf(transaction.accountId)} → ${nameOf(transaction.toAccountId)}`
                    : nameOf(transaction.accountId)}
                </Text>
              </Flex>
              <Text
                size="2"
                className="amt"
                color={transaction.kind === 'income' ? 'jade' : undefined}
                style={{ minWidth: 92, textAlign: 'right' }}
              >
                {transaction.kind === 'expense' ? '−' : transaction.kind === 'income' ? '+' : ''}
                {formatRM(transaction.amount)}
              </Text>
              <Button
                variant="ghost"
                size="1"
                aria-label={`Buang transaksi ${transaction.note || KIND_LABEL[transaction.kind]}`}
                onClick={() => {
                  dispatch({ type: 'removeTransaction', id: transaction.id })
                  toast('Transaksi dibuang', {
                    action: {
                      label: 'Batal',
                      onClick: () => dispatch({ type: 'addTransaction', transaction }),
                    },
                    duration: 6000,
                  })
                }}
              >
                ×
              </Button>
            </Flex>
          </div>
        ))}

        <Separator size="4" my="3" />
        <Flex justify="between" py="2">
          <Text size="2" color="gray">
            Jumlah masuk
          </Text>
          <Text size="2" className="amt" color="jade">
            {formatRM(income)}
          </Text>
        </Flex>
        <Flex justify="between" py="2">
          <Text size="2" color="gray">
            Belanja
          </Text>
          <Text size="2" className="amt">
            {formatRM(spent)}
          </Text>
        </Flex>
        <Flex justify="between" py="2">
          <Text size="2" weight="bold">
            Tinggal
          </Text>
          <Text size="2" weight="bold" className="amt" color={income - spent < 0 ? 'red' : 'jade'}>
            {formatRM(income - spent)}
          </Text>
        </Flex>
        {rate !== null && (
          <Badge color={rate < 0 ? 'red' : 'jade'} variant="soft" mt="2">
            Kadar simpanan {(rate * 100).toFixed(1)}%
          </Badge>
        )}
      </Card>

      {accountsWithFlow.length > 0 && (
        <>
          <Text
            as="p"
            size="1"
            color="gray"
            weight="medium"
            mt="4"
            mb="1"
            style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
          >
            Aliran per akaun
          </Text>
          <Card mb="3">
            {accountsWithFlow.map(({ account, flow }, index) => (
              <div key={account.id}>
                {index > 0 && <Separator size="4" />}
                <Flex justify="between" py="2">
                  <Text size="2">{account.name}</Text>
                  <Text size="1" color="gray">
                    masuk {formatRM(flow.masuk)} · keluar {formatRM(flow.keluar)}
                  </Text>
                </Flex>
              </div>
            ))}
          </Card>
        </>
      )}

      <Text
        as="p"
        size="1"
        color="gray"
        weight="medium"
        mt="4"
        mb="1"
        style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
      >
        Bajet bulan ini
      </Text>
      <Card>
        {EXPENSE_CATEGORIES.map((c, index) => {
          const limit = effectiveBudgets.find((b) => b.category === c.id)?.amount ?? 0
          const used = byCategory[c.id] ?? 0
          const over = limit > 0 && used > limit
          return (
            <div key={c.id}>
              {index > 0 && <Separator size="4" />}
              <Flex justify="between" align="center" gap="3" py="2">
                <Text size="2" style={{ flex: 1 }}>
                  {c.name}
                </Text>
                <Text size="1" color={over ? 'red' : 'gray'}>
                  {formatRM(used)}
                  {limit > 0 ? ` / ${formatRM(limit)}` : ''}
                </Text>
                <TextField.Root
                  type="number"
                  min="0"
                  value={budgetFor(c.id)}
                  onChange={(e) => setBudgetEdits({ ...budgetEdits, [c.id]: e.target.value })}
                  onBlur={() => saveBudget(c.id)}
                  placeholder="0.00"
                  style={{ width: 130, textAlign: 'right' }}
                />
              </Flex>
            </div>
          )
        })}
      </Card>

      <Flex justify="between" align="center" mt="4" mb="2">
        <Text size="1" color="gray" weight="medium" style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Bil bulan ini
        </Text>
        <Button variant="ghost" size="1" onClick={() => setBillOpen(!billOpen)}>
          {billOpen ? 'Tutup' : '+ Bil'}
        </Button>
      </Flex>

      {billOpen && (
        <Card mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="1" color="gray">
              Nama bil
              <TextField.Root
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                placeholder="Internet"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="120.00"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Hari bayar
              <TextField.Root
                type="number"
                min="1"
                max="31"
                value={billDay}
                onChange={(e) => setBillDay(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </Text>
            <Button onClick={addBill} disabled={!billName.trim()}>
              Simpan bil
            </Button>
          </Flex>
        </Card>
      )}

      {data.bills.length === 0 && !billOpen && (
        <Text as="p" size="2" color="gray">
          Belum ada bil tetap.
        </Text>
      )}
      {data.bills.map((bill) => (
        <Flex key={bill.id} justify="between" align="center" gap="3" py="2">
          <Text as="label" size="2" style={{ flex: 1 }}>
            <Flex gap="2" align="center">
              <Checkbox
                aria-label={`Tandakan ${bill.name} sudah dibayar`}
                checked={paidIds.has(bill.id)}
                onCheckedChange={() => dispatch({ type: 'toggleBillPaid', billId: bill.id, month })}
              />
              {bill.name}
              <Text size="1" color="gray">
                · hari {bill.dueDay}
              </Text>
            </Flex>
          </Text>
          <Text size="2" className="amt" color={paidIds.has(bill.id) ? 'gray' : undefined}>
            {formatRM(bill.amount)}
          </Text>
          <Button
            variant="ghost"
            size="1"
            aria-label={`Buang bil ${bill.name}`}
            onClick={() => dispatch({ type: 'removeBill', id: bill.id })}
          >
            ×
          </Button>
        </Flex>
      ))}
      {data.bills.length > 0 && (
        <Text as="p" size="2" color="gray">
          Belum bayar: {formatRM(bills.unpaid)} daripada {formatRM(bills.total)}
        </Text>
      )}

      <Text
        as="p"
        size="1"
        color="gray"
        weight="medium"
        mt="4"
        mb="1"
        style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
      >
        Pelepasan cukai {month.slice(0, 4)}
      </Text>
      <Card>
        <Text size="1" color="gray" style={{ textTransform: 'uppercase', letterSpacing: '0.14em' }}>
          Jumlah terkumpul
        </Text>
        <Heading size="5" className="num" mt="1">
          {formatRM(reliefTotal)}
        </Heading>
        {reliefs.map((reliefRow) => (
          <Flex key={reliefRow.id} justify="between" py="2">
            <Text size="2" color="gray">
              {reliefRow.name}
            </Text>
            <Text size="2" className="amt" color={reliefRow.spent > 0 ? undefined : 'gray'}>
              {formatRM(reliefRow.spent)} / {formatRM(reliefRow.cap)}
            </Text>
          </Flex>
        ))}
        <Text as="p" size="1" color="gray" mb="0">
          Had ikut senarai LHDN biasa. Sahkan sebelum e-Filing.
        </Text>
      </Card>
    </>
  )
}
