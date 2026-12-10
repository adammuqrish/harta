import { z } from 'zod'

const MONTH = /^\d{4}-\d{2}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const CATEGORIES = ['retirement', 'fund', 'cash', 'debt']

const accountSchema = z.object(
  {
    id: z.string({ error: 'Akaun perlu id.' }).min(1, 'Akaun perlu id.'),
    name: z
      .string({ error: 'Akaun perlu nama.' })
      .trim()
      .min(1, 'Akaun perlu nama.')
      .max(80, 'Nama akaun terlalu panjang.'),
    category: z.enum(CATEGORIES, { error: 'Kategori akaun tak sah.' }),
    liquid: z.boolean({ error: 'Tanda boleh cair mesti boolean.' }),
    zakat: z.boolean({ error: 'Tanda zakat mesti boolean.' }),
    performance: z.boolean({ error: 'Tanda prestasi mesti boolean.' }).optional(),
    bucket: z.enum(['spending', 'saving', 'investment'], { error: 'Bucket akaun tak sah.' }).optional(),
    archivedAt: z.string().regex(MONTH, 'Bulan arkib tak sah.').nullable(),
  },
  { error: 'Akaun mesti objek.' },
)

const balanceSchema = z.object(
  {
    accountId: z.string({ error: 'Baki merujuk akaun yang tiada.' }),
    month: z.string({ error: 'Bulan baki tak sah.' }).regex(MONTH, 'Bulan baki tak sah.'),
    amount: z.number({ error: 'Jumlah baki mesti nombor.' }).finite('Jumlah baki mesti nombor.'),
    contribution: z
      .number({ error: 'Modal ditambah mesti nombor.' })
      .finite('Modal ditambah mesti nombor.')
      .min(0, 'Modal ditambah mesti sifar atau lebih.')
      .optional(),
    withdrawal: z
      .number({ error: 'Wang ditarik mesti nombor.' })
      .finite('Wang ditarik mesti nombor.')
      .min(0, 'Wang ditarik mesti sifar atau lebih.')
      .optional(),
  },
  { error: 'Baki mesti objek.' },
)

const goalSchema = z.object(
  {
    id: z.string({ error: 'Matlamat perlu id.' }).min(1, 'Matlamat perlu id.'),
    name: z
      .string({ error: 'Matlamat perlu nama.' })
      .trim()
      .min(1, 'Matlamat perlu nama.')
      .max(80, 'Nama matlamat terlalu panjang.'),
    target: z.number({ error: 'Sasaran matlamat mesti nombor.' }),
    targetDate: z
      .string()
      .regex(DATE, 'Tarikh sasaran tak sah.')
      .nullable(),
  },
  { error: 'Matlamat mesti objek.' },
)

const transactionSchema = z.object(
  {
    id: z.string({ error: 'Transaksi perlu id.' }).min(1, 'Transaksi perlu id.'),
    date: z.string({ error: 'Tarikh transaksi tak sah.' }).regex(DATE, 'Tarikh transaksi tak sah.'),
    kind: z.enum(['income', 'expense', 'transfer'], { error: 'Jenis transaksi tak sah.' }),
    amount: z.number({ error: 'Jumlah transaksi mesti nombor.' }).finite('Jumlah transaksi mesti nombor.'),
    accountId: z.string().nullable(),
    toAccountId: z.string().nullable(),
    category: z.string().max(40, 'Kategori terlalu panjang.').nullable(),
    note: z.string().max(200, 'Nota terlalu panjang.').optional(),
    relief: z.string().max(40, 'Kategori kelegaan terlalu panjang.').nullable().optional(),
  },
  { error: 'Transaksi mesti objek.' },
)

const budgetSchema = z.object(
  {
    month: z.string({ error: 'Bulan bajet tak sah.' }).regex(MONTH, 'Bulan bajet tak sah.'),
    category: z
      .string({ error: 'Kategori bajet diperlukan.' })
      .min(1, 'Kategori bajet diperlukan.')
      .max(40, 'Kategori bajet terlalu panjang.'),
    amount: z.number({ error: 'Jumlah bajet mesti nombor.' }).finite('Jumlah bajet mesti nombor.'),
  },
  { error: 'Bajet mesti objek.' },
)

const billSchema = z.object(
  {
    id: z.string({ error: 'Bil perlu id.' }).min(1, 'Bil perlu id.'),
    name: z
      .string({ error: 'Bil perlu nama.' })
      .trim()
      .min(1, 'Bil perlu nama.')
      .max(80, 'Nama bil terlalu panjang.'),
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

const goldPriceSchema = z.object({
  date: z.string().regex(DATE, 'Tarikh harga emas tak sah.'),
  pricePerGram: z.number().finite(),
})

const potSchema = z.object(
  {
    id: z.string({ error: 'Pot perlu id.' }).min(1, 'Pot perlu id.'),
    name: z
      .string({ error: 'Pot perlu nama.' })
      .trim()
      .min(1, 'Pot perlu nama.')
      .max(80, 'Nama pot terlalu panjang.'),
    target: z.number({ error: 'Sasaran pot mesti nombor.' }).finite('Sasaran pot mesti nombor.'),
    order: z.number().int().min(0),
  },
  { error: 'Pot mesti objek.' },
)

export const hartaSchema = z
  .object({
    version: z.literal(1, { error: 'Versi data tak dikenali.' }),
    settings: z
      .object({
        goldPerGram: z.number().nullable().optional(),
        goldFetchedAt: z.string().nullable().optional(),
        monthlySpend: z.number().finite().optional(),
        haulStart: z.string().nullable().optional(),
        lastExportAt: z.string().nullable().optional(),
        rev: z.number().int().optional(),
      })
      .optional(),
    accounts: z.array(accountSchema, { error: 'Senarai akaun diperlukan.' }),
    balances: z.array(balanceSchema, { error: 'Senarai baki diperlukan.' }),
    goals: z.array(goalSchema, { error: 'Senarai matlamat tak sah.' }).optional(),
    transactions: z.array(transactionSchema, { error: 'Senarai transaksi tak sah.' }).optional(),
    budgets: z.array(budgetSchema, { error: 'Senarai bajet tak sah.' }).optional(),
    bills: z.array(billSchema, { error: 'Senarai bil tak sah.' }).optional(),
    billPayments: z.array(paymentSchema, { error: 'Senarai bayaran bil tak sah.' }).optional(),
    pots: z.array(potSchema, { error: 'Senarai pot tak sah.' }).optional(),
    goldPrices: z.array(goldPriceSchema).optional(),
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

    const transactionIds = new Set()
    for (const transaction of data.transactions ?? []) {
      if (transactionIds.has(transaction.id)) {
        ctx.addIssue({ code: 'custom', message: 'Id transaksi berulang.' })
        return
      }
      transactionIds.add(transaction.id)
      const accountRefs = [transaction.accountId, transaction.toAccountId].filter((id) => id != null)
      if (accountRefs.some((id) => !accountIds.has(id))) {
        ctx.addIssue({ code: 'custom', message: 'Transaksi merujuk akaun yang tiada.' })
        return
      }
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
