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
  Text,
  TextField,
  Select,
} from '@radix-ui/themes'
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
  incomeInMonth,
  monthlyBudgetTotal,
  reliefTotals,
  savingsRate,
  spentByCategory,
  spentInMonth,
} from '../lib/budget'

const CATEGORY_NAME: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c.name]),
)

function reliefName(id: string): string {
  return RELIEFS.find((r) => r.id === id)?.name ?? id
}

export default function Money() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('makan')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateOf(new Date()))
  const [relief, setRelief] = useState('none')
  const [billOpen, setBillOpen] = useState(false)
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})
  const [incomeOpen, setIncomeOpen] = useState(false)
  const [incomeSource, setIncomeSource] = useState('')
  const [incomeAmount, setIncomeAmount] = useState('')
  const [incomeDate, setIncomeDate] = useState(dateOf(new Date()))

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
  const monthIncomes = data.incomes
    .filter((i) => i.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  const incomeTotal = incomeInMonth(data.incomes, month)
  const rate = savingsRate(incomeTotal, spent)

  function addIncome() {
    const value = parseAmount(incomeAmount)
    if (!incomeSource.trim() || value === null || !/^\d{4}-\d{2}-\d{2}$/.test(incomeDate)) return
    dispatch({
      type: 'addIncome',
      income: {
        id: crypto.randomUUID(),
        date: incomeDate,
        source: incomeSource.trim(),
        amount: value,
      },
    })
    setIncomeSource('')
    setIncomeAmount('')
    setIncomeOpen(false)
  }

  function addExpense() {
    const value = parseAmount(amount)
    if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    const expense: Expense = {
      id: crypto.randomUUID(),
      date,
      amount: value,
      category,
      note: note.trim(),
      relief: relief === 'none' ? null : relief,
    }
    dispatch({ type: 'addExpense', expense })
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
    // a half-typed number must not silently become a zero budget
    if (edit.trim() !== '' && value === null) return
    dispatch({ type: 'setBudget', month, category: categoryId, amount: value ?? 0 })
  }

  const paidIds = new Set(data.billPayments.filter((p) => p.month === month).map((p) => p.billId))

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
        Bulan
        <TextField.Root
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={{ marginTop: 6 }}
        />
      </Text>

      <Flex justify="between" align="center" mb="2">
        <Text size="1" color="gray" weight="medium" style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Pendapatan {formatMonth(month)}
        </Text>
        <Button variant="ghost" size="1" onClick={() => setIncomeOpen(!incomeOpen)}>
          {incomeOpen ? 'Tutup' : '+ Pendapatan'}
        </Button>
      </Flex>

      {incomeOpen && (
        <Card mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="1" color="gray">
              Sumber
              <TextField.Root
                value={incomeSource}
                onChange={(e) => setIncomeSource(e.target.value)}
                placeholder="Gaji"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
                placeholder="0.00"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Tarikh
              <TextField.Root
                type="date"
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </Text>
            <Button onClick={addIncome} disabled={!incomeSource.trim() || parseAmount(incomeAmount) === null}>
              Simpan pendapatan
            </Button>
          </Flex>
        </Card>
      )}

      <Card mb="3">
        {monthIncomes.length === 0 && (
          <Text as="p" size="2" color="gray" m="0">
            Belum ada pendapatan bulan ini.
          </Text>
        )}
        {monthIncomes.map((income, index) => (
          <div key={income.id}>
            {index > 0 && <Separator size="4" />}
            <Flex justify="between" align="center" gap="3" py="2">
              <Flex direction="column" style={{ flex: 1 }}>
                <Text size="2">{income.source}</Text>
                <Text size="1" color="gray">
                  {income.date.slice(8, 10)}/{income.date.slice(5, 7)}
                </Text>
              </Flex>
              <Text size="2" className="amt">
                {formatRM(income.amount)}
              </Text>
              <Button
                variant="ghost"
                size="1"
                aria-label={`Buang pendapatan ${income.source}`}
                onClick={() => {
                  dispatch({ type: 'removeIncome', id: income.id })
                  toast('Pendapatan dibuang', {
                    action: {
                      label: 'Batal',
                      onClick: () => dispatch({ type: 'addIncome', income }),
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

        <Separator size="4" my="2" />
        <Flex justify="between" py="1">
          <Text size="2" color="gray">
            Jumlah masuk
          </Text>
          <Text size="2" className="amt">
            {formatRM(incomeTotal)}
          </Text>
        </Flex>
        <Flex justify="between" py="1">
          <Text size="2" color="gray">
            Belanja
          </Text>
          <Text size="2" className="amt">
            {formatRM(spent)}
          </Text>
        </Flex>
        <Flex justify="between" py="1">
          <Text size="2" weight="bold">
            Tinggal
          </Text>
          <Text size="2" weight="bold" className="amt" color={incomeTotal - spent < 0 ? 'red' : 'jade'}>
            {formatRM(incomeTotal - spent)}
          </Text>
        </Flex>
        {rate !== null && (
          <Badge color={rate < 0 ? 'red' : 'jade'} variant="soft" mt="1">
            Kadar simpanan {(rate * 100).toFixed(1)}%
          </Badge>
        )}
      </Card>

      <Flex gap="2" mb="3">
        <Button onClick={() => setOpen(!open)}>{open ? 'Tutup' : '+ Belanja'}</Button>
      </Flex>

      {open && (
        <Card mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="1" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                autoFocus
                style={{ marginTop: 6 }}
              />
            </Text>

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
              Nota
              <TextField.Root
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nasi lemak"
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

            <Button onClick={addExpense} disabled={parseAmount(amount) === null}>
              Simpan belanja
            </Button>
          </Flex>
        </Card>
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
        Belanja {formatMonth(month)}
      </Text>
      {monthExpenses.length === 0 && (
        <Text as="p" size="2" color="gray">
          Belum ada belanja bulan ini.
        </Text>
      )}
      {monthExpenses.length > 0 && (
        <Card size="1">
          {monthExpenses.map((expense, index) => (
            <div key={expense.id}>
              {index > 0 && <Separator size="4" />}
              <Flex justify="between" align="center" gap="3" py="2">
                <Flex direction="column" style={{ flex: 1 }}>
                  <Text size="2">
                    {expense.note || CATEGORY_NAME[expense.category] || expense.category}
                  </Text>
                  <Text size="1" color="gray">
                    {expense.date.slice(8, 10)}/{expense.date.slice(5, 7)}
                    {expense.relief ? ` · ${reliefName(expense.relief)}` : ''}
                  </Text>
                </Flex>
                <Text size="2" className="amt">
                  {formatRM(expense.amount)}
                </Text>
                <Button
                  variant="ghost"
                  size="1"
                  aria-label={`Buang belanja ${expense.note || CATEGORY_NAME[expense.category] || expense.category}`}
                  onClick={() => {
                    dispatch({ type: 'removeExpense', id: expense.id })
                    toast('Belanja dibuang', {
                      action: {
                        label: 'Batal',
                        onClick: () => dispatch({ type: 'addExpense', expense }),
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
        </Card>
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
          <Flex key={reliefRow.id} justify="between" py="1">
            <Text size="2" color="gray">
              {reliefRow.name}
            </Text>
            <Text size="2" className="amt">
              {formatRM(reliefRow.spent)} / {formatRM(reliefRow.cap)}
            </Text>
          </Flex>
        ))}
        <Text as="p" size="1" color="gray" mb="0">
          Had ikut senarai LHDN biasa. Sahkan sebelum e-Filing.
        </Text>
        <Badge color="gray" variant="soft" mt="2">
          Panduan sahaja
        </Badge>
      </Card>
    </>
  )
}
