import dayjs from 'dayjs'
import type { Bill, HartaData, Transaction } from '../data/types'

export function billTransactionId(billId: string, month: string): string {
  return `bill-${billId}-${month}`
}

export function billTransaction(bill: Bill, month: string): Transaction {
  const day = Math.min(bill.dueDay, dayjs(`${month}-01`).daysInMonth())
  return {
    id: billTransactionId(bill.id, month),
    date: `${month}-${String(day).padStart(2, '0')}`,
    kind: 'expense',
    amount: bill.amount,
    accountId: null,
    toAccountId: null,
    category: 'bil',
    note: bill.name,
    relief: null,
  }
}

export function isBillTransaction(id: string): boolean {
  return id.startsWith('bill-')
}

// imported data may carry bill rows without a tick, or ticks without a row
export function reconcileBillTransactions(data: HartaData): HartaData {
  const paidIds = new Set(
    data.billPayments.map((p) => billTransactionId(p.billId, p.month)),
  )
  const transactions = data.transactions.filter(
    (t) => !isBillTransaction(t.id) || paidIds.has(t.id),
  )
  const known = new Set(transactions.map((t) => t.id))
  for (const payment of data.billPayments) {
    const bill = data.bills.find((b) => b.id === payment.billId)
    if (bill === undefined) continue
    const id = billTransactionId(payment.billId, payment.month)
    if (known.has(id)) continue
    transactions.push(billTransaction(bill, payment.month))
    known.add(id)
  }
  return { ...data, transactions }
}
