const CATEGORIES = ['retirement', 'fund', 'cash', 'debt']
const MONTH = /^\d{4}-\d{2}$/

// The API is the trust boundary for the database, so it checks the payload itself
// instead of trusting the browser. Returns an error message, or null when valid.
export function validatePayload(value) {
  if (typeof value !== 'object' || value === null) return 'Data mesti objek.'
  if (value.version !== 1) return 'Versi data tak dikenali.'
  if (!Array.isArray(value.accounts)) return 'Senarai akaun diperlukan.'
  if (!Array.isArray(value.balances)) return 'Senarai baki diperlukan.'

  const ids = new Set()
  for (const account of value.accounts) {
    if (typeof account !== 'object' || account === null) return 'Akaun mesti objek.'
    if (typeof account.id !== 'string' || account.id === '') return 'Akaun perlu id.'
    if (typeof account.name !== 'string' || account.name.trim() === '') return 'Akaun perlu nama.'
    if (!CATEGORIES.includes(account.category)) return 'Kategori akaun tak sah.'
    if (typeof account.liquid !== 'boolean') return 'Tanda boleh cair mesti boolean.'
    if (typeof account.zakat !== 'boolean') return 'Tanda zakat mesti boolean.'
    if (account.archivedAt !== null && !MONTH.test(account.archivedAt ?? '')) {
      return 'Bulan arkib tak sah.'
    }
    if (ids.has(account.id)) return 'Id akaun berulang.'
    ids.add(account.id)
  }

  const seen = new Set()
  for (const balance of value.balances) {    if (typeof balance !== 'object' || balance === null) return 'Baki mesti objek.'
    if (!ids.has(balance.accountId)) return 'Baki merujuk akaun yang tiada.'
    if (typeof balance.month !== 'string' || !MONTH.test(balance.month)) {
      return 'Bulan baki tak sah.'
    }
    if (!Number.isFinite(balance.amount)) return 'Jumlah baki mesti nombor.'
    const key = `${balance.accountId}:${balance.month}`
    if (seen.has(key)) return 'Baki berganda untuk akaun dan bulan yang sama.'
    seen.add(key)
  }

  if (value.goals !== undefined) {    if (!Array.isArray(value.goals)) return 'Senarai matlamat tak sah.'
    const goalIds = new Set()
    for (const goal of value.goals) {
      if (typeof goal !== 'object' || goal === null) return 'Matlamat mesti objek.'
      if (typeof goal.id !== 'string' || goal.id === '') return 'Matlamat perlu id.'
      if (typeof goal.name !== 'string' || goal.name.trim() === '') return 'Matlamat perlu nama.'
      if (!Number.isFinite(goal.target)) return 'Sasaran matlamat mesti nombor.'
      if (typeof goal.targetDate !== 'string') return 'Tarikh sasaran diperlukan.'
      if (goalIds.has(goal.id)) return 'Id matlamat berulang.'
      goalIds.add(goal.id)
    }
  }

  const expenses = value.expenses ?? []
  if (!Array.isArray(expenses)) return 'Senarai belanja tak sah.'
  const expenseIds = new Set()
  for (const expense of expenses) {
    if (typeof expense !== 'object' || expense === null) return 'Belanja mesti objek.'
    if (typeof expense.id !== 'string' || expense.id === '') return 'Belanja perlu id.'
    if (typeof expense.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(expense.date)) {
      return 'Tarikh belanja tak sah.'
    }
    if (!Number.isFinite(expense.amount)) return 'Jumlah belanja mesti nombor.'
    if (typeof expense.category !== 'string' || expense.category === '') {
      return 'Kategori belanja diperlukan.'
    }
    if (expenseIds.has(expense.id)) return 'Id belanja berulang.'
    expenseIds.add(expense.id)
  }

  const budgets = value.budgets ?? []
  if (!Array.isArray(budgets)) return 'Senarai bajet tak sah.'
  const budgetKeys = new Set()
  for (const budget of budgets) {
    if (typeof budget !== 'object' || budget === null) return 'Bajet mesti objek.'
    if (typeof budget.month !== 'string' || !MONTH.test(budget.month)) return 'Bulan bajet tak sah.'
    if (typeof budget.category !== 'string' || budget.category === '') {
      return 'Kategori bajet diperlukan.'
    }
    if (!Number.isFinite(budget.amount)) return 'Jumlah bajet mesti nombor.'
    const key = `${budget.month}:${budget.category}`
    if (budgetKeys.has(key)) return 'Bajet berganda untuk kategori dan bulan yang sama.'
    budgetKeys.add(key)
  }

  const bills = value.bills ?? []
  if (!Array.isArray(bills)) return 'Senarai bil tak sah.'
  const billIds = new Set()
  for (const bill of bills) {
    if (typeof bill !== 'object' || bill === null) return 'Bil mesti objek.'
    if (typeof bill.id !== 'string' || bill.id === '') return 'Bil perlu id.'
    if (typeof bill.name !== 'string' || bill.name.trim() === '') return 'Bil perlu nama.'
    if (!Number.isFinite(bill.amount)) return 'Jumlah bil mesti nombor.'
    if (!Number.isInteger(bill.dueDay) || bill.dueDay < 1 || bill.dueDay > 31) {
      return 'Hari bil mesti 1 hingga 31.'
    }
    if (billIds.has(bill.id)) return 'Id bil berulang.'
    billIds.add(bill.id)
  }

  const payments = value.billPayments ?? []
  if (!Array.isArray(payments)) return 'Senarai bayaran bil tak sah.'
  for (const payment of payments) {
    if (typeof payment !== 'object' || payment === null) return 'Bayaran bil mesti objek.'
    if (!billIds.has(payment.billId)) return 'Bayaran merujuk bil yang tiada.'
    if (typeof payment.month !== 'string' || !MONTH.test(payment.month)) {
      return 'Bulan bayaran tak sah.'
    }
  }

  return null
}
