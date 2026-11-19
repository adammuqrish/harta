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
    category: null,
    note: bill.name,
    relief: null,
  }
}

// old ticks and imported data have no transaction, so fill them in on load
export function reconcileBillTransactions(data: HartaData): HartaData {
  const transactions = [...data.transactions]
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
