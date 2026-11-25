import { useMemo, useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, Coins, Plus, Search, ShieldCheck, TrendingUp } from 'lucide-react'
import { useHarta } from '../data/store'
import { dashboardKpis } from '../lib/dashboard-kpis'
import { carriedBudgets, spentByCategory } from '../lib/budget'
import { accountValue, firstMonth, lastUpdated, networthSeries } from '../lib/networth'
import { lastNMonths, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { EXPENSE_CATEGORIES } from '../data/labels'
import { Screen } from '../components/ui'

type Range = '1M' | '6M' | 'YTD' | 'ALL'

function emptyText(value: number | null | undefined): string {
  return value === null || value === undefined ? 'Belum ada data' : formatRM(value)
}

export default function Dashboard() {
  const { data, dispatch } = useHarta()
  const month = lastUpdated(data) ?? monthOf(new Date())
  const [range, setRange] = useState<Range>('6M')
  const [query, setQuery] = useState('')
  const [topupGoal, setTopupGoal] = useState<string | null>(null)
  const [topupAccount, setTopupAccount] = useState('')
  const [topupAmount, setTopupAmount] = useState('')

  const kpis = dashboardKpis(data, month)

  const months = useMemo(() => {
    const first = firstMonth(data) ?? month
    const count = range === '1M' ? 2 : range === '6M' ? 6 : range === 'YTD' ? Number(month.slice(5)) : 24
    return lastNMonths(month, count).filter((m) => m >= first)
  }, [data, month, range])

  const chartData = months.map((m, i) => ({ month: m.slice(5), value: networthSeries(data, [m])[0] ?? 0, i }))

  const budgets = carriedBudgets(data.budgets, month)
  const spent = spentByCategory(data.transactions, month)
  const categories = EXPENSE_CATEGORIES.map((c) => {
    const limit = budgets.find((b) => b.category === c.id)?.amount ?? 0
    const used = spent[c.id] ?? 0
    const pct = limit > 0 ? (used / limit) * 100 : 0
    return { ...c, limit, used, pct }
  }).filter((c) => c.limit > 0 || c.used > 0)

  const transactions = data.transactions
    .filter((t) => t.date.startsWith(month))
    .filter((t) => t.note.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 8)

  function saveTopup() {
    const amount = Number(topupAmount)
    if (!topupAccount || !Number.isFinite(amount) || amount <= 0) return
    const contribution = data.balances.find(
      (b) => b.accountId === topupAccount && b.month === month,
    )?.contribution
    dispatch({ type: 'setBalance', accountId: topupAccount, month, amount, contribution })
    setTopupGoal(null)
    setTopupAmount('')
  }

  return (
    <Screen>
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card
          title="Total Net Worth"
          value={emptyText(kpis.netWorth)}
          tone={kpis.netWorth < 0 ? 'bad' : 'good'}
          note={
            kpis.netWorth < 0
              ? 'Nilai negatif kerana hutang'
              : kpis.netChange === null
                ? undefined
                : `${kpis.netChange >= 0 ? '+' : ''}${formatRM(kpis.netChange)} dari bulan lepas`
          }
        />
        <Card title="Monthly Cash Flow" value={emptyText(kpis.income - kpis.spent)} tone={kpis.income - kpis.spent < 0 ? 'bad' : 'good'} note={`Masuk ${formatRM(kpis.income)} · Keluar ${formatRM(kpis.spent)}`} />
        <Card title="Investment Value" value={emptyText(kpis.investmentValue)} tone="neutral" note={kpis.roi === null ? 'Belum ada ROI' : `ROI ${(kpis.roi * 100).toFixed(1)}%`} />
        <Card
          title="Safe-to-Spend / day"
          value={kpis.safeToSpend === null ? 'Belum ada bajet' : formatRM(kpis.safeToSpend)}
          tone={kpis.safeToSpend === null ? 'warn' : 'neutral'}
          note={kpis.hasBudget ? undefined : 'Belum ada bajet'}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[65fr_35fr]">
        <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Portfolio &amp; Net Worth Growth</h2>
            <div className="flex gap-1">
              {(['1M', '6M', 'YTD', 'ALL'] as Range[]).map((r) => (
                <button key={r} type="button" onClick={() => setRange(r)} className={`rounded px-2 py-1 text-xs ${range === r ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'text-[var(--muted)] hover:bg-[var(--panel-raised)]'}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          {chartData.length < 2 ? (
            <p className="py-10 text-center text-sm text-[var(--muted)]">Belum cukup bulan untuk carta</p>
          ) : (
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis hide />
                  <Tooltip formatter={(v) => <span data-money>{formatRM(Number(v))}</span>} />
                  <Area type="monotone" dataKey="value" stroke="#10B981" fill="#ECFDF5" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <h2 className="mb-3 text-sm font-semibold">Monthly Budget &amp; Categories</h2>
          {categories.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada bajet atau belanja bulan ini</p>
          ) : (
            <div className="space-y-3">
              {categories.map((c) => (
                <div key={c.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{c.name}</span>
                    <span data-money className={c.pct > 100 ? 'text-[var(--danger)]' : c.pct > 70 ? 'text-[var(--warning)]' : 'text-[var(--accent)]'}>
                      {formatRM(c.used)} / {formatRM(c.limit)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded bg-[var(--panel-raised)]">
                    <div className={`h-full rounded ${c.pct > 100 ? 'bg-rose-500' : c.pct > 70 ? 'bg-amber-500' : 'bg-[var(--accent)]'}`} style={{ width: `${Math.min(100, c.pct)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[40fr_60fr]">
        <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <h2 className="mb-3 text-sm font-semibold">Financial Goals</h2>
          {data.goals.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada matlamat</p>
          ) : (
            <div className="space-y-3">
              {data.goals.map((g) => {
                const pct = g.target > 0 ? Math.min(100, (kpis.netWorth / g.target) * 100) : 0
                return (
                  <div key={g.id} className="rounded-lg border border-[var(--line)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{g.name}</span>
                      <span className="text-xs text-[var(--muted)]" data-money>{formatRM(g.target)}</span>
                    </div>
                    <div className="my-2 h-2 overflow-hidden rounded bg-[var(--panel-raised)]">
                      <div className="h-full rounded bg-[var(--accent)]" style={{ width: `${Math.max(0, pct)}%` }} />
                    </div>
                    <button type="button" onClick={() => setTopupGoal(g.id)} className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline">
                      <Plus size={12} /> Topup
                    </button>
                    {topupGoal === g.id && (
                      <div className="mt-2 flex gap-2">
                        <select value={topupAccount} onChange={(e) => setTopupAccount(e.target.value)} className="min-w-0 flex-1 rounded border border-[var(--line)] px-2 py-1 text-xs">
                          <option value="">Pilih akaun</option>
                          {data.accounts.filter((a) => a.archivedAt === null).map((a) => (
                            <option key={a.id} value={a.id}>{a.name} · {formatRM(accountValue(data, a, month))}</option>
                          ))}
                        </select>
                        <input type="number" min="0" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} placeholder="Baki baru" className="w-24 rounded border border-[var(--line)] px-2 py-1 text-xs" />
                        <button type="button" onClick={saveTopup} className="rounded bg-[var(--accent)] px-2 py-1 text-xs text-[#062E22]">Simpan</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Transactions</h2>
            <div className="flex items-center gap-1 rounded border border-[var(--line)] px-2 py-1">
              <Search size={12} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari" className="w-28 text-xs outline-none" />
            </div>
          </div>
          {transactions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada transaksi bulan ini</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-t border-[var(--line)]">
                    <td className="py-2">
                      <div className="font-medium">{t.note || t.category || t.kind}</div>
                      <div className="text-xs text-[var(--muted)]">{t.date}</div>
                    </td>
                    <td className="py-2 text-xs text-[var(--muted)]">{t.kind}</td>
                    <td className={`py-2 text-right tabular-nums ${t.kind === 'income' ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`} data-money>
                      {t.kind === 'income' ? '+' : '−'}{formatRM(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
    </Screen>
  )
}

function Card({ title, value, tone, note }: { title: string; value: string; tone: 'good' | 'bad' | 'warn' | 'neutral'; note?: string }) {
  const Icon = tone === 'good' ? TrendingUp : tone === 'bad' ? ArrowDownRight : tone === 'warn' ? ShieldCheck : Coins
  const color = tone === 'good' ? 'text-[var(--accent)]' : tone === 'bad' ? 'text-[var(--danger)]' : tone === 'warn' ? 'text-[var(--warning)]' : 'text-[var(--text)]'
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 transition hover:shadow-md">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
        <span>{title}</span>
        <Icon size={16} className={color} />
      </div>
      <div className={`text-xl font-semibold tabular-nums ${color}`} data-money>{value}</div>
      {note && <div data-money className="mt-1 text-xs text-[var(--muted)]">{note}</div>}
    </div>
  )
}


