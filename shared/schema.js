import { z } from 'zod'

const MONTH = /^\d{4}-\d{2}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const CATEGORIES = ['retirement', 'fund', 'cash', 'debt']

const accountSchema = z.object(
  {
    id: z.string({ error: 'Akaun perlu id.' }).min(1, 'Akaun perlu id.'),
    name: z.string({ error: 'Akaun perlu nama.' }).trim().min(1, 'Akaun perlu nama.'),
    category: z.enum(CATEGORIES, { error: 'Kategori akaun tak sah.' }),
    liquid: z.boolean({ error: 'Tanda boleh cair mesti boolean.' }),
    zakat: z.boolean({ error: 'Tanda zakat mesti boolean.' }),
    archivedAt: z.string().regex(MONTH, 'Bulan arkib tak sah.').nullable(),
  },
  { error: 'Akaun mesti objek.' },
)

const balanceSchema = z.object(
  {
    accountId: z.string({ error: 'Baki merujuk akaun yang tiada.' }),
    month: z.string({ error: 'Bulan baki tak sah.' }).regex(MONTH, 'Bulan baki tak sah.'),
    amount: z.number({ error: 'Jumlah baki mesti nombor.' }).finite('Jumlah baki mesti nombor.'),
  },
  { error: 'Baki mesti objek.' },
)

const goalSchema = z.object(
  {
    id: z.string({ error: 'Matlamat perlu id.' }).min(1, 'Matlamat perlu id.'),
    name: z.string({ error: 'Matlamat perlu nama.' }).trim().min(1, 'Matlamat perlu nama.'),
    target: z.number({ error: 'Sasaran matlamat mesti nombor.' }),
    targetDate: z.string({ error: 'Tarikh sasaran diperlukan.' }),
  },
  { error: 'Matlamat mesti objek.' },
)

const expenseSchema = z.object(
  {
    id: z.string({ error: 'Belanja perlu id.' }).min(1, 'Belanja perlu id.'),
    date: z.string({ error: 'Tarikh belanja tak sah.' }).regex(DATE, 'Tarikh belanja tak sah.'),
    amount: z.number({ error: 'Jumlah belanja mesti nombor.' }).finite('Jumlah belanja mesti nombor.'),
    category: z
      .string({ error: 'Kategori belanja diperlukan.' })
      .min(1, 'Kategori belanja diperlukan.'),
    note: z.string().optional(),
    relief: z.string().nullable().optional(),
  },
  { error: 'Belanja mesti objek.' },
)

const incomeSchema = z.object(
  {
    id: z.string({ error: 'Pendapatan perlu id.' }).min(1, 'Pendapatan perlu id.'),
    date: z.string({ error: 'Tarikh pendapatan tak sah.' }).regex(DATE, 'Tarikh pendapatan tak sah.'),
    source: z.string({ error: 'Sumber pendapatan diperlukan.' }).min(1, 'Sumber pendapatan diperlukan.'),
    amount: z.number({ error: 'Jumlah pendapatan mesti nombor.' }).finite('Jumlah pendapatan mesti nombor.'),
  },
  { error: 'Pendapatan mesti objek.' },
)

const budgetSchema = z.object(  {
    month: z.string({ error: 'Bulan bajet tak sah.' }).regex(MONTH, 'Bulan bajet tak sah.'),
    category: z.string({ error: 'Kategori bajet diperlukan.' }).min(1, 'Kategori bajet diperlukan.'),
    amount: z.number({ error: 'Jumlah bajet mesti nombor.' }).finite('Jumlah bajet mesti nombor.'),
  },
  { error: 'Bajet mesti objek.' },
)

const billSchema = z.object(
  {
    id: z.string({ error: 'Bil perlu id.' }).min(1, 'Bil perlu id.'),
    name: z.string({ error: 'Bil perlu nama.' }).trim().min(1, 'Bil perlu nama.'),
    amount: z.number({ error: 'Jumlah bil mesti nombor.' }).finite('Jumlah bil mesti nombor.'),
    dueDay: z
      .number({ error: 'Hari bil mesti 1 hingga 31.' })
      .int('Hari bil mesti 1 hingga 31.')
      .min(1, 'Hari bil mesti 1 hingga 31.')
      .max(31, 'Hari bil mesti 1 hingga 31.'),
  },
  { error: 'Bil mesti objek.' },
)

const paymentSchema = z.object(
  {
    billId: z.string({ error: 'Bayaran merujuk bil yang tiada.' }),
    month: z.string({ error: 'Bulan bayaran tak sah.' }).regex(MONTH, 'Bulan bayaran tak sah.'),
  },
  { error: 'Bayaran bil mesti objek.' },
)

export const hartaSchema = z
  .object({
    version: z.literal(1, { error: 'Versi data tak dikenali.' }),
    accounts: z.array(accountSchema, { error: 'Senarai akaun diperlukan.' }),
    balances: z.array(balanceSchema, { error: 'Senarai baki diperlukan.' }),
    goals: z.array(goalSchema, { error: 'Senarai matlamat tak sah.' }).optional(),
    expenses: z.array(expenseSchema, { error: 'Senarai belanja tak sah.' }).optional(),
    incomes: z.array(incomeSchema, { error: 'Senarai pendapatan tak sah.' }).optional(),
    budgets: z.array(budgetSchema, { error: 'Senarai bajet tak sah.' }).optional(),
    bills: z.array(billSchema, { error: 'Senarai bil tak sah.' }).optional(),
    billPayments: z.array(paymentSchema, { error: 'Senarai bayaran bil tak sah.' }).optional(),
  })
  .superRefine((data, ctx) => {
    const accountIds = new Set()
    for (const account of data.accounts) {
      if (accountIds.has(account.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id akaun berulang.' })
        return
      }
      accountIds.add(account.id)
    }

    const balanceKeys = new Set()
    for (const balance of data.balances) {
      if (!accountIds.has(balance.accountId)) {
        ctx.addIssue({ code: 'custom', message: 'Baki merujuk akaun yang tiada.' })
        return
      }
      const key = `${balance.accountId}:${balance.month}`
      if (balanceKeys.has(key)) {
        ctx.addIssue({ code: 'custom', message: 'Baki berganda untuk akaun dan bulan yang sama.' })
        return
      }
      balanceKeys.add(key)
    }

    const goalIds = new Set()
    for (const goal of data.goals ?? []) {
      if (goalIds.has(goal.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id matlamat berulang.' })
        return
      }
      goalIds.add(goal.id)
    }

    const expenseIds = new Set()
    for (const expense of data.expenses ?? []) {
      if (expenseIds.has(expense.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id belanja berulang.' })
        return
      }
      expenseIds.add(expense.id)
    }

    const incomeIds = new Set()
    for (const income of data.incomes ?? []) {
      if (incomeIds.has(income.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id pendapatan berulang.' })
        return
      }
      incomeIds.add(income.id)
    }

    const budgetKeys = new Set()
    for (const budget of data.budgets ?? []) {
      const key = `${budget.month}:${budget.category}`
      if (budgetKeys.has(key)) {
        ctx.addIssue({ code: 'custom', message: 'Bajet berganda untuk kategori dan bulan yang sama.' })
        return
      }
      budgetKeys.add(key)
    }

    const billIds = new Set()
    for (const bill of data.bills ?? []) {
      if (billIds.has(bill.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id bil berulang.' })
        return
      }
      billIds.add(bill.id)
    }

    for (const payment of data.billPayments ?? []) {
      if (!billIds.has(payment.billId)) {
        ctx.addIssue({ code: 'custom', message: 'Bayaran merujuk bil yang tiada.' })
        return
      }
    }
  })

export function validatePayload(value) {
  if (typeof value !== 'object' || value === null) return 'Data mesti objek.'
  const result = hartaSchema.safeParse(value)
  if (result.success) return null
  return result.error.issues[0]?.message ?? 'Data tak sah.'
}
