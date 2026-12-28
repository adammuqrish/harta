import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownRight, Coins, Plus, ShieldCheck, TrendingUp } from 'lucide-react'
import { useHarta } from '../data/store'
import { dashboardKpis } from '../lib/dashboard-kpis'
import { allTimePerformance, annualPerformance, reviewPerformance, type ReviewRow } from '../lib/performance'
import { carriedBudgets, spentByCategory } from '../lib/budget'
import { accountValue, firstMonth, lastUpdated } from '../lib/networth'
import { scopeAccounts, scopeValue } from '../lib/chart-series'
import { formatMonth, lastNMonths, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { EXPENSE_CATEGORIES, KIND_LABEL } from '../data/labels'
import { Alert, Badge, Bar, Card, Screen, SearchInput, Tabs } from '../components/ui'
import { MoneyInput, Progress, Select } from '../components/form-controls'

type Range = '1M' | '6M' | 'YTD' | 'ALL'

const RANGE_ITEMS: { value: Range; label: string }[] = [
  { value: '1M', label: '1M' },
  { value: '6M', label: '6M' },
  { value: 'YTD', label: 'YTD' },
  { value: 'ALL', label: 'ALL' },
]

const RANGE_DESCRIPTION: Record<Range, string> = {
  '1M': 'sebulan',
  '6M': '6 bulan',
  YTD: 'tahun ini',
  ALL: 'semua masa',
}

const SCOPE_LABELS: Record<string, string> = {
  net: 'Nilai bersih',
  investment: 'Pelaburan',
  saving: 'Simpanan',
  spending: 'Dompet',
  cash: 'Tunai',
  retirement: 'Persaraan',
}

const SUMMARY_SCOPES = [
  { value: 'net', label: 'Jumlah nilai bersih' },
  { value: 'investment', label: 'Pelaburan' },
  { value: 'saving', label: 'Simpanan' },
  { value: 'spending', label: 'Dompet' },
  { value: 'cash', label: 'Tunai' },
  { value: 'retirement', label: 'Persaraan' },
]

function emptyText(value: number | null | undefined): string {
  return value === null || value === undefined ? 'Belum ada data' : formatRM(value)
}

function formatPercent(value: number | null): string {
  if (value === null) return '-'
  const rounded = Number((value * 100).toFixed(1))
  return `${rounded < 0 ? '\u2212' : ''}${Math.abs(rounded).toFixed(1)}%`
}

function formatGain(gain: number | null, percent: number | null): string {
  return gain === null ? '-' : `${formatRM(gain)} (${formatPercent(percent)})`
}

type ChartPoint = {
  month: string
  value: number
  i: number
  fullMonth: string
  accounts: { name: string; value: number }[]
}

export function ChartTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: unknown }> }) {
  const point = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !point) return null
  return (
    <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, fontSize: 12, padding: 8, width: 'max-content', maxWidth: 'min(260px, calc(100vw - 24px))' }}>
      <div className="text-[var(--muted)]">{point.fullMonth}</div>
      <div data-money className="font-semibold tabular-nums text-[var(--text)]">{formatRM(point.value)}</div>
      <div className="mt-1" style={{ maxHeight: 180, overflowY: 'auto', paddingRight: 16, pointerEvents: 'auto' }}>
        {point.accounts.map((account) => (
          <div key={account.name} className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[var(--text)]">{account.name}</span>
            <span data-money className="shrink-0 text-right tabular-nums text-[var(--text)]">{formatRM(account.value)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data, dispatch } = useHarta()
  const month = lastUpdated(data) ?? monthOf(new Date())
  const currentMonth = monthOf(new Date())
  const latestBalanceMonth = lastUpdated(data)
  const [searchParams, setSearchParams] = useSearchParams()
  const askedRange = searchParams.get('range')
  const range: Range =
    askedRange === '1M' || askedRange === '6M' || askedRange === 'YTD' || askedRange === 'ALL' ? askedRange : '6M'
  const askedScope = searchParams.get('scope')
  const scope =
    askedScope !== null && (askedScope in SCOPE_LABELS || data.accounts.some((a) => a.id === askedScope))
      ? askedScope
      : 'net'
  const [query, setQuery] = useState('')
  const [topupGoal, setTopupGoal] = useState<string | null>(null)
  const [topupAccount, setTopupAccount] = useState('')
  const [topupAmount, setTopupAmount] = useState('')

  function setFilter(key: 'range' | 'scope', value: string, defaultValue: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value === defaultValue) next.delete(key)
      else next.set(key, value)
      return next
    })
  }

  const kpis = dashboardKpis(data, month)
  const review = reviewPerformance(data, month)
  const allTime = allTimePerformance(data, month)
  const annualReview = annualPerformance(data, month)
  const previousDecember = `${Number(month.slice(0, 4)) - 1}-12`
  const investmentNote = (
    <span className={`flex flex-wrap gap-x-3 gap-y-1 ${review.totals.gain < 0 ? 'text-[var(--danger)]' : ''}`}>
      <span>ROI {formatPercent(review.totals.percent)}</span>
      <span>Untung {formatRM(review.totals.gain)}</span>
    </span>
  )

  const months = useMemo(() => {
    const first = firstMonth(data) ?? month
    const count = range === '1M' ? 2 : range === '6M' ? 6 : range === 'YTD' ? Number(month.slice(5)) : 24
    return lastNMonths(month, count).filter((m) => m >= first)
  }, [data, month, range])

  const chartData = useMemo(
    () =>
      months.map((m, i) => ({
        month: m.slice(5),
        value: scopeValue(data, m, scope),
        i,
        fullMonth: formatMonth(m),
        accounts: scopeAccounts(data, m, scope),
      })),
    [months, data, scope],
  )
  const scopeTitle = SCOPE_LABELS[scope] ?? data.accounts.find((a) => a.id === scope)?.name ?? 'Carta'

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
    const amount = parseAmount(topupAmount)
    const account = data.accounts.find((a) => a.id === topupAccount)
    if (!account || amount === null || amount <= 0) return
    const savedBalance = data.balances.find(
      (b) => b.accountId === topupAccount && b.month === month,
    )
    const balance = accountValue(data, account, month) + amount
    const contribution = (savedBalance?.contribution ?? 0) + amount
    const withdrawal = savedBalance?.withdrawal ?? 0
    dispatch({ type: 'setBalance', accountId: topupAccount, month, amount: balance, contribution, withdrawal })
    setTopupGoal(null)
    setTopupAmount('')
  }

  return (
    <Screen>
    <h1 className="sr-only">Dashboard</h1>
    <div className="space-y-3">
      {(latestBalanceMonth === null || latestBalanceMonth < currentMonth) && (
        <Alert tone="warning" role="status" className="mb-3">
          {latestBalanceMonth === null ? 'Belum ada baki.' : `Baki terakhir ${formatMonth(latestBalanceMonth)}.`}{' '}
          Bulan {formatMonth(currentMonth)} belum diisi.{' '}
          <Link to={`/update?month=${currentMonth}`} className="font-medium underline">
            Isi baki bulan ini
          </Link>
          .
        </Alert>
      )}
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Jumlah Nilai Bersih"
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
        <KpiCard
          title="Aliran Tunai Bulanan"
          value={emptyText(kpis.income - kpis.spent)}
          tone={kpis.income - kpis.spent < 0 ? 'bad' : 'good'}
          note={<span className="flex flex-wrap gap-x-3 gap-y-1"><span>Masuk {formatRM(kpis.income)}</span><span>Keluar {formatRM(kpis.spent)}</span></span>}
        />
        <KpiCard
          title="Nilai Pelaburan"
          value={emptyText(kpis.investmentValue)}
          tone="neutral"
          note={investmentNote}
        />
        <KpiCard
          title="Selamat Belanja / hari"
          value={kpis.safeToSpend === null ? 'Belum ada bajet' : formatRM(kpis.safeToSpend)}
          tone={kpis.safeToSpend === null ? 'warn' : 'neutral'}
          note={kpis.hasBudget ? undefined : 'Belum ada bajet'}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[65fr_35fr]">
        <Card>
          <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 text-sm font-semibold">{scopeTitle}</h2>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Tabs
                aria-label="Julat carta"
                prefix="dashboard-range"
                panelId="dashboard-chart"
                variant="slider"
                items={RANGE_ITEMS}
                value={range}
                onValueChange={(r) => setFilter('range', r, '6M')}
              />
              <Select.Root value={scope} onValueChange={(v) => setFilter('scope', v, 'net')}>
                <Select.Trigger aria-label="Skop carta" className="w-full min-w-0 max-w-full text-xs sm:w-auto" />
                <Select.Content>
                  <Select.Group>
                    <Select.Label>Ringkasan</Select.Label>
                    {SUMMARY_SCOPES.map((option) => (
                      <Select.Item key={option.value} value={option.value}>{option.label}</Select.Item>
                    ))}
                  </Select.Group>
                  <Select.Group>
                    <Select.Label>Akaun</Select.Label>
                    {data.accounts.map((a) => (
                      <Select.Item key={a.id} value={a.id}>{a.name}</Select.Item>
                    ))}
                  </Select.Group>
                </Select.Content>
              </Select.Root>
            </div>
          </div>
          <div id="dashboard-chart" role="tabpanel" aria-labelledby={`dashboard-range-tab-${RANGE_ITEMS.findIndex((item) => item.value === range)}`}>
            {chartData.length < 2 ? (
              <p className="py-10 text-center text-sm text-[var(--muted)]">Belum cukup bulan untuk carta</p>
            ) : (
              <div role="img" aria-label={`Carta garis ${scopeTitle} untuk ${RANGE_DESCRIPTION[range]}`} className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis hide />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="linear"
                      dataKey="value"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      dot={({ cx, cy, index }) =>
                        cx !== undefined && cy !== undefined ? (
                          <rect key={index} x={cx - 2} y={cy - 2} width={4} height={4} fill="var(--accent)" />
                        ) : (
                          <g />
                        )
                      }
                      activeDot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold">Bajet &amp; Kategori Bulanan</h2>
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
                  <Bar value={c.used} max={c.limit} label={c.name} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Semakan untung</h2>
        <div className="min-w-0 space-y-3">
          <section className="min-w-0">
            <h3 className="text-xs font-semibold text-[var(--muted)]">Semua masa</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">Kumulatif sejak baki pertama direkodkan</p>
            <ReviewTable rows={allTime.rows} totals={allTime.totals} />
          </section>
          <section className="min-w-0 border-t border-[var(--line)] pt-3">
            <h3 className="text-xs font-semibold text-[var(--muted)]">Dividen tahunan</h3>
            {annualReview.rows.some((row) => row.gain === null) && (
              <p className="mt-1 text-xs text-[var(--muted)]">
                <Link to={`/update?month=${previousDecember}`} className="hover:underline">Isi baki {formatMonth(previousDecember)} untuk kiraan tahunan</Link>
              </p>
            )}
            <ReviewTable rows={annualReview.rows} totals={annualReview.totals} yearly />
          </section>
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[40fr_60fr]">
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Matlamat Kewangan</h2>
          {data.goals.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada matlamat</p>
          ) : (
            <div className="space-y-3">
              {data.goals.map((g) => {
                return (
                  <div key={g.id} className="rounded-[18px] bg-[var(--panel-raised)] p-3">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">{g.name}</span>
                      <span className="text-xs text-[var(--muted)]" data-money>{formatRM(g.target)}</span>
                    </div>
                    <div className="my-2">
                      <Progress value={g.target > 0 ? Math.max(0, Math.min(100, (kpis.netWorth / g.target) * 100)) : 0} aria-label={`Kemajuan ${g.name}`} />
                    </div>
                    <button
                      type="button"
                      aria-expanded={topupGoal === g.id}
                      aria-controls={`topup-${g.id}`}
                      aria-label={`Topup untuk ${g.name}`}
                      onClick={() => setTopupGoal(topupGoal === g.id ? null : g.id)}
                      className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                    >
                      <Plus size={12} /> Topup
                    </button>
                    {topupGoal === g.id && (
                      <div id={`topup-${g.id}`} className="mt-2 flex flex-wrap items-end gap-2">
                        <label className="min-w-[140px] flex-1 text-xs text-[var(--muted)]">Pilih akaun
                          <Select.Root value={topupAccount} onValueChange={setTopupAccount}>
                            <Select.Trigger
                              aria-label="Pilih akaun"
                              placeholder="Pilih akaun"
                              className="mt-1 w-full min-w-0 border border-[var(--line)] bg-[var(--panel)]"
                            />
                            <Select.Content>
                              {data.accounts.filter((a) => a.archivedAt === null).map((a) => (
                                <Select.Item key={a.id} value={a.id}>{a.name} ({formatRM(accountValue(data, a, month))})</Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Root>
                        </label>
                        <label className="w-24 text-xs text-[var(--muted)]">Jumlah tambah (RM)
                          <MoneyInput value={topupAmount} onChange={setTopupAmount} className="ui-control mt-1 w-full border border-[var(--line)] bg-[var(--panel)]" />
                        </label>
                        <button
                          type="button"
                          onClick={saveTopup}
                          disabled={
                            !data.accounts.some((a) => a.id === topupAccount && a.archivedAt === null) ||
                            (parseAmount(topupAmount) ?? 0) <= 0
                          }
                          className="ui-button ui-button-sm ui-button-primary"
                        >
                          Simpan
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <h2 className="min-w-0 text-sm font-semibold">Transaksi Terkini</h2>
              <Link to="/duit" className="text-xs font-medium text-[var(--accent)] hover:underline">
                Lihat semua
              </Link>
            </div>
            <SearchInput
              iconSize={14}
              id="dashboard-transaction-search"
              aria-label="Cari transaksi"
              data-compact-input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari"
            />
          </div>
          {transactions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Belum ada transaksi bulan ini</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="min-w-0 py-2">
                      <div className="truncate font-medium">{t.note || t.category || t.kind}</div>
                      <div className="text-xs text-[var(--muted)]">{t.date}</div>
                    </td>
                    <td className="py-2 text-xs text-[var(--muted)]">
                      <Badge tone={t.kind === 'income' ? 'success' : t.kind === 'expense' ? 'danger' : 'info'}>
                        {KIND_LABEL[t.kind]}
                      </Badge>
                    </td>
                    <td className={`py-2 text-right tabular-nums ${t.kind === 'income' ? 'text-[var(--accent)]' : t.kind === 'expense' ? 'text-[var(--danger)]' : ''}`} data-money>
                      {t.kind === 'income' ? '+' : t.kind === 'expense' ? '−' : ''}{formatRM(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
    </Screen>
  )
}

function ReviewTable({ rows, totals, yearly = false }: { rows: ReviewRow[]; totals: { contributions: number; withdrawals: number; gain: number | null; percent: number | null }; yearly?: boolean }) {
  if (rows.length === 0) return <p className="mt-1 text-xs text-[var(--muted)]">Belum ada akaun</p>
  return (
    <table className="mt-2 w-full text-xs">
      <caption className="sr-only">{yearly ? 'Dividen tahunan' : 'Semakan untung semua masa'}</caption>
      <thead className="hidden text-[var(--muted)] sm:table-header-group">
        <tr>
          <th scope="col" className="py-1.5 text-left font-medium">Akaun</th>
          <th scope="col" className="py-1.5 pl-3 text-right font-medium">Baki</th>
          <th scope="col" className="py-1.5 pl-3 text-right font-medium">Masuk</th>
          <th scope="col" className="py-1.5 pl-3 text-right font-medium">Keluar</th>
          <th scope="col" className="py-1.5 pl-3 text-right font-medium">Untung</th>
        </tr>
      </thead>
      <tbody className="mt-1 flex min-w-0 flex-col gap-2 sm:table-row-group">
        {rows.map((row) => (
          <tr key={row.accountId} className="flex min-w-0 flex-col gap-1 sm:table-row">
            <th scope="row" className="min-w-0 truncate py-1.5 pr-3 text-left text-sm font-medium">{row.name}</th>
            <td className="min-w-0 py-1.5 pl-3 sm:text-right">
              <span className="text-[var(--muted)] sm:hidden">Baki </span>
              {row.hasBalance ? <span data-money className="tabular-nums">{formatRM(row.balance)}</span> : <span className="text-[var(--muted)]">Belum ada baki</span>}
            </td>
            <td className="min-w-0 py-1.5 pl-3 sm:text-right">
              <span className="text-[var(--muted)] sm:hidden">{yearly ? 'Masuk tahun ini' : 'Masuk'} </span><span data-money className="tabular-nums">{formatRM(row.contribution)}</span>
            </td>
            <td className="min-w-0 py-1.5 pl-3 sm:text-right">
              <span className="text-[var(--muted)] sm:hidden">{yearly ? 'Keluar tahun ini' : 'Keluar'} </span><span data-money className="tabular-nums">{formatRM(row.withdrawal)}</span>
            </td>
            <td className="min-w-0 py-1.5 pl-3 sm:text-right">
              <span className="text-[var(--muted)] sm:hidden">{yearly ? 'Untung tahun ini' : 'Untung'} </span><span data-money className={`tabular-nums font-semibold ${row.gain === null ? 'text-[var(--muted)]' : row.gain >= 0 ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}>{formatGain(row.gain, row.percent)}</span>
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot className="mt-2 flex min-w-0 flex-col gap-1 border-t border-[var(--line)] font-semibold sm:table-footer-group">
        <tr className="flex min-w-0 flex-col gap-1 sm:table-row">
          <th scope="row" className="min-w-0 pb-1.5 pr-3 pt-2 text-left">Jumlah</th>
          <td className="hidden pb-1.5 pl-3 pt-2 sm:table-cell" />
          <td className="min-w-0 pb-1.5 pl-3 pt-2 sm:text-right"><span className="text-[var(--muted)] sm:hidden">Masuk </span><span data-money className="tabular-nums">{formatRM(totals.contributions)}</span></td>
          <td className="min-w-0 pb-1.5 pl-3 pt-2 sm:text-right"><span className="text-[var(--muted)] sm:hidden">Keluar </span><span data-money className="tabular-nums">{formatRM(totals.withdrawals)}</span></td>
          <td className="min-w-0 pb-1.5 pl-3 pt-2 sm:text-right"><span className="text-[var(--muted)] sm:hidden">Untung </span><span data-money className={`tabular-nums ${totals.gain === null ? 'text-[var(--muted)]' : totals.gain >= 0 ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}>{formatGain(totals.gain, totals.percent)}</span></td>
        </tr>
      </tfoot>
    </table>
  )
}

function KpiCard({ title, value, tone, note }: { title: string; value: string; tone: 'good' | 'bad' | 'warn' | 'neutral'; note?: ReactNode }) {
  const Icon = tone === 'good' ? TrendingUp : tone === 'bad' ? ArrowDownRight : tone === 'warn' ? ShieldCheck : Coins
  const color = tone === 'good' ? 'text-[var(--accent)]' : tone === 'bad' ? 'text-[var(--danger)]' : tone === 'warn' ? 'text-[var(--warning)]' : 'text-[var(--text)]'
  return (
    <div className="ui-card bg-[var(--panel)] p-4">
      <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-1 text-xs text-[var(--muted)]">
        <span>{title}</span>
        <Icon size={16} className={color} />
      </div>
      <div className={`text-xl font-semibold tabular-nums ${color}`} data-money>{value}</div>
      {note && <div data-money className="mt-1 text-xs text-[var(--muted)]">{note}</div>}
    </div>
  )
}


