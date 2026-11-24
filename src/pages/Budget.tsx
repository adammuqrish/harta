import { useState } from 'react'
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
} from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { Bill } from '../data/types'
import { EXPENSE_CATEGORIES } from '../data/labels'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import {
  billTotals,
  carriedBudgets,
  monthlyBudgetTotal,
  reliefTotals,
  spentByCategory,
  spentInMonth,
} from '../lib/budget'
import WinIcon from '../components/WinIcon'

export default function Budget() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})
  const [billOpen, setBillOpen] = useState(false)
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')

  const effective = carriedBudgets(data.budgets, month)
  const total = monthlyBudgetTotal(effective, month)
  const spent = spentInMonth(data.transactions, month)
  const byCategory = spentByCategory(data.transactions, month)
  const bills = billTotals(data.bills, data.billPayments, month)
  const reliefs = reliefTotals(data.transactions, month.slice(0, 4))
  const reliefTotal = reliefs.reduce((sum, r) => sum + r.spent, 0)
  const paidIds = new Set(data.billPayments.filter((p) => p.month === month).map((p) => p.billId))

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
      // an empty box means "no limit", not a limit of zero
      dispatch({ type: 'clearBudget', month, category: categoryId })
      return
    }
    const value = parseAmount(edit)
    if (value === null) return
    dispatch({ type: 'setBudget', month, category: categoryId, amount: value })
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
      <Heading as="h1" size="7" mb="2" className="page-title">
        Bajet & bil
      </Heading>
      <div className="rule" aria-hidden="true" style={{ marginBottom: 16 }} />

      <Text as="label" size="2" color="gray" style={{ display: 'block', marginBottom: 16 }}>
        Bulan
        <TextField.Root
          type="month"
          size="3"
          value={month}
          onChange={(e) => e.target.value !== '' && setMonth(e.target.value)}
          style={{ marginTop: 6 }}
        />
      </Text>

      <Card mb="4">
        <Flex justify="between" align="center" mb="2">
          <Text size="2" color="gray">
            Had bulan ini
          </Text>
          <Text size="3" weight="bold" className="amt">
            {total === 0 ? 'Belum ditetapkan' : formatRM(total)}
          </Text>
        </Flex>
        <Text as="p" size="2" color="gray" mb="3">
          Dah belanja {formatRM(spent)}.
        </Text>

        {EXPENSE_CATEGORIES.map((c, index) => {
          const limit = effective.find((b) => b.category === c.id)?.amount ?? 0
          const used = byCategory[c.id] ?? 0
          const over = limit > 0 && used > limit
          return (
            <div key={c.id}>
              {index > 0 && <Separator size="4" />}
              <Flex justify="between" align="center" gap="3" py="3">
                <Text size="3" style={{ flex: 1 }}>
                  {c.name}
                </Text>
                <Text size="2" color={over ? 'red' : 'gray'} className="amt" style={{ minWidth: 110, textAlign: 'right' }}>
                  {formatRM(used)}
                  {limit > 0 ? ` / ${formatRM(limit)}` : ''}
                </Text>
                <TextField.Root
                  type="number"
                  min="0"
                  size="2"
                  value={budgetFor(c.id)}
                  onChange={(e) => setBudgetEdits({ ...budgetEdits, [c.id]: e.target.value })}
                  onBlur={() => saveBudget(c.id)}
                  placeholder="had"
                  style={{ width: 110, textAlign: 'right' }}
                />
              </Flex>
            </div>
          )
        })}
      </Card>

      <Flex justify="between" align="center" mb="2">
        <Text size="3" weight="bold">
          Bil bulan ini
        </Text>
        <Button variant="ghost" size="2" onClick={() => setBillOpen(!billOpen)}>
          <Flex gap="2" align="center">
            <WinIcon name={billOpen ? 'menu' : 'plus'} />
            {billOpen ? 'Tutup' : 'Bil'}
          </Flex>
        </Button>
      </Flex>

      {billOpen && (
        <Card mb="3">
          <Flex direction="column" gap="3">
            <Text as="label" size="2" color="gray">
              Nama bil
              <TextField.Root
                size="3"
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                placeholder="Internet"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="2" color="gray">
              Jumlah (RM)
              <TextField.Root
                type="number"
                min="0"
                size="3"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="120.00"
                style={{ marginTop: 6 }}
              />
            </Text>
            <Text as="label" size="2" color="gray">
              Hari bayar
              <TextField.Root
                type="number"
                min="1"
                max="31"
                size="3"
                value={billDay}
                onChange={(e) => setBillDay(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </Text>
            <Button size="3" onClick={addBill} disabled={!billName.trim()}>
              Simpan bil
            </Button>
          </Flex>
        </Card>
      )}

      {data.bills.length === 0 && !billOpen && (
        <Text as="p" size="3" color="gray">
          Belum ada bil tetap.
        </Text>
      )}
      {data.bills.map((bill) => (
        <Flex key={bill.id} justify="between" align="center" gap="3" py="3">
          <Text as="label" size="3" style={{ flex: 1 }}>
            <Flex gap="2" align="center">
              <Checkbox
                aria-label={`Tandakan ${bill.name} sudah dibayar`}
                checked={paidIds.has(bill.id)}
                onCheckedChange={() => dispatch({ type: 'toggleBillPaid', billId: bill.id, month })}
              />
              {bill.name}
              <Text size="2" color="gray">
                hari {bill.dueDay}
              </Text>
            </Flex>
          </Text>
          <Text size="3" className="amt" color={paidIds.has(bill.id) ? 'gray' : undefined}>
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
        <Text as="p" size="3" color="gray">
          Belum bayar {formatRM(bills.unpaid)} daripada {formatRM(bills.total)}.
        </Text>
      )}

      <Text as="p" size="3" weight="bold" mt="5" mb="2">
        Pelepasan cukai {month.slice(0, 4)}
      </Text>
      <Card mb="4">
        <Flex justify="between" align="center" mb="2">
          <Text size="2" color="gray">
            Jumlah terkumpul
          </Text>
          <Text size="3" weight="bold" className="amt">
            {formatRM(reliefTotal)}
          </Text>
        </Flex>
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

      <Flex justify="center">
        <Badge color="gray" variant="soft">
          {formatMonth(month)}
        </Badge>
      </Flex>
    </>
  )
}
