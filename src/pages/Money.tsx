import { useState } from 'react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  Flex,
  Heading,
  Separator,
  Select,
  Text,
  TextField,
} from '@radix-ui/themes'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import type { Transaction, TransactionKind } from '../data/types'
import { EXPENSE_CATEGORIES, RELIEFS } from '../data/labels'
import { dateOf, formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { incomeInMonth, savingsRate, spentInMonth } from '../lib/budget'
import { isBillTransaction } from '../lib/bills'
import SectionLabel from '../components/SectionLabel'
import WinIcon from '../components/WinIcon'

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

  const spendable = data.accounts.filter((a) => a.archivedAt === null)
  const nameOf = (id: string | null) =>
    id === null ? 'Tanpa akaun' : (data.accounts.find((a) => a.id === id)?.name ?? 'Tanpa akaun')

  const monthTransactions = data.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const spent = spentInMonth(data.transactions, month)
  const income = incomeInMonth(data.transactions, month)
  const rate = savingsRate(income, spent)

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
    parseAmount(amount) !== null && (kind !== 'transfer' || (toAccountId !== '' && toAccountId !== accountId))

  return (
    <>
      <Heading as="h1" size="7" mb="2" className="page-title">
        Belanja
      </Heading>
      <div className="rule" aria-hidden="true" style={{ marginBottom: 16 }} />

      <Card className="hero" mb="3">
        <SectionLabel>Belanja {formatMonth(month)}</SectionLabel>
        <Heading size="8" className="num" mt="1">
          {formatRM(spent)}
        </Heading>
        <Flex gap="3" mt="2" wrap="wrap">
          <Text size="2" color="gray">
            Masuk {formatRM(income)}
          </Text>
          <Text size="2" color={income - spent < 0 ? 'red' : 'jade'}>
            Tinggal {formatRM(income - spent)}
          </Text>
        </Flex>
        {rate !== null && (
          <Badge color={rate < 0 ? 'red' : 'jade'} variant="soft" mt="2">
            {(rate * 100).toFixed(1)}% disimpan
          </Badge>
        )}
      </Card>

      <Flex justify="between" align="center" gap="3" mb="3" wrap="wrap">
        <TextField.Root
          type="month"
          size="2"
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          style={{ width: 190 }}
        />
        <Flex gap="3" align="center">
          <Button variant="soft" size="2" asChild>
            <Link to="/bajet">Bajet & bil</Link>
          </Button>
          <Button size="3" onClick={() => setOpen(!open)}>
            <Flex gap="2" align="center">
              <WinIcon name={open ? 'menu' : 'plus'} />
              {open ? 'Tutup' : 'Tambah'}
            </Flex>
          </Button>
        </Flex>
      </Flex>

      {open && (
        <Card size="2" mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="2" color="gray">
              Jenis
              <Select.Root value={kind} onValueChange={(v) => setKind(v as TransactionKind)}>
                <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                <Select.Content>
                  <Select.Item value="expense">Keluar (belanja)</Select.Item>
                  <Select.Item value="income">Masuk (duit diterima)</Select.Item>
                  <Select.Item value="transfer">Pindah antara akaun</Select.Item>
                </Select.Content>
              </Select.Root>
            </Text>

            <Text as="label" size="2" color="gray">
              Akaun (pilihan)
              <Select.Root
                value={accountId === '' ? 'none' : accountId}
                onValueChange={(v) => setAccountId(v === 'none' ? '' : v)}
              >
                <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                <Select.Content>
                  <Select.Item value="none">Tiada akaun</Select.Item>
                  {spendable.map((account) => (
                    <Select.Item key={account.id} value={account.id}>
                      {account.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Text>

            {kind === 'transfer' && (
              <Text as="label" size="2" color="gray">
                Ke akaun
                <Select.Root value={toAccountId} onValueChange={setToAccountId}>
                  <Select.Trigger style={{ marginTop: 6, width: '100%' }} placeholder="Pilih akaun" />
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

            <Text as="label" size="2" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                size="3"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                style={{ marginTop: 6 }}
              />
            </Text>

            <Text as="label" size="2" color="gray">
              Tarikh
              <TextField.Root
                type="date"
                size="3"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </Text>

            {kind === 'expense' && (
              <>
                <Text as="label" size="2" color="gray">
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
                <Text as="label" size="2" color="gray">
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

            <Text as="label" size="2" color="gray">
              Nota
              <TextField.Root
                size="3"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nasi lemak"
                style={{ marginTop: 6 }}
              />
            </Text>

            <Button size="3" onClick={saveTransaction} disabled={!canSave}>
              Simpan
            </Button>
          </Flex>
        </Card>
      )}

      <Card>
        {monthTransactions.length === 0 && (
          <Text as="p" size="3" color="gray" m="0">
            Belum ada rekod bulan ini.
          </Text>
        )}
        {monthTransactions.map((transaction, index) => (
          <div key={transaction.id}>
            {index > 0 && <Separator size="4" />}
            <Flex align="center" gap="3" py="3">
              <Badge
                color={transaction.kind === 'income' ? 'jade' : transaction.kind === 'expense' ? 'amber' : 'blue'}
                variant="soft"
                size="2"
                style={{ width: 70, justifyContent: 'center', flex: 'none' }}
              >
                {KIND_LABEL[transaction.kind]}
              </Badge>
              <Flex direction="column" style={{ flex: 1, minWidth: 0 }}>
                <Text size="3">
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
                size="3"
                className="amt"
                color={transaction.kind === 'income' ? 'jade' : undefined}
                style={{ minWidth: 96, textAlign: 'right' }}
              >
                {transaction.kind === 'expense' ? '−' : transaction.kind === 'income' ? '+' : ''}
                {formatRM(transaction.amount)}
              </Text>
              {!isBillTransaction(transaction.id) && (
                <Button
                  className="w7-mini w7-mini-danger"
                  variant="ghost"
                  size="1"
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
                >
                  ×
                </Button>
              )}
            </Flex>
          </div>
        ))}
      </Card>
    </>
  )
}

