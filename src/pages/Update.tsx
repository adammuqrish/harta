import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { useHarta } from '../data/store'
import type { Account } from '../data/types'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import { formatRM } from '../lib/money'
import { isPerformanceAccount } from '../lib/performance'
import { balanceUpdatesToSave } from '../lib/update-plan'
import { suggestedWithdrawal, suggestedContribution, duplicateWarning, withdrawalBreakdown } from '../lib/withdrawal-suggestion'
import { Button, MonthStep, PageTitle, Card, Section } from '../components/ui'
import { Input } from '../components/form-controls'

function bucketRank(account: Account): number {
  if (account.bucket === 'investment') return 0
  if (account.bucket === 'saving') return 1
  return 2
}

export default function Update() {
  const { data, dispatch } = useHarta()
  const [searchParams] = useSearchParams()
  const askedMonth = searchParams.get('month')
  const [month, setMonth] = useState(
    askedMonth !== null && /^\d{4}-\d{2}$/.test(askedMonth) ? askedMonth : monthOf(new Date()),
  )
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [contributions, setContributions] = useState<Record<string, string>>({})
  const [withdrawals, setWithdrawals] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const active = useMemo(
    () => data.accounts.filter((a) => a.archivedAt === null).sort((a, b) => bucketRank(a) - bucketRank(b)),
    [data.accounts],
  )
  const updates = balanceUpdatesToSave(data, month, active, edits, contributions, withdrawals)
  
  // Prefill suggested withdrawal for spending performance accounts only when
  // the user has not entered (and no saved) manual withdrawal for that account.
  // Each account gets its own suggestion so Go+ and Money+ are not double-counted.
  useEffect(() => {
    setWithdrawals((prev) => {
      let changed = false
      const next = { ...prev }
      for (const account of active) {
        if (!isPerformanceAccount(account) || account.bucket !== 'spending') continue
        const saved = data.balances.find((b) => b.accountId === account.id && b.month === month)
        if (saved?.withdrawal) continue
        if (prev[account.id] !== undefined) continue
        const suggestion = suggestedWithdrawal(data, month, account.id)
        if (suggestion <= 0) continue
        next[account.id] = String(suggestion)
        changed = true
      }
      return changed ? next : prev
    })
  }, [month, data, active])

  // Prefill suggested contribution for any performance account receiving a
  // transfer, only when no saved/manual contribution exists.
  useEffect(() => {
    setContributions((prev) => {
      let changed = false
      const next = { ...prev }
      for (const account of active) {
        if (!isPerformanceAccount(account)) continue
        const saved = data.balances.find((b) => b.accountId === account.id && b.month === month)
        if (saved?.contribution) continue
        if (prev[account.id] !== undefined) continue
        const suggestion = suggestedContribution(data, month, account.id)
        if (suggestion <= 0) continue
        next[account.id] = String(suggestion)
        changed = true
      }
      return changed ? next : prev
    })
  }, [month, data, active])

  function changeMonth(next: string) {
    if (next === '') return
    setMonth(next)
    setEdits({})
    setContributions({})
    setWithdrawals({})
    setSaved(null)
  }

  function valueOf(accountId: string): string {
    const edit = edits[accountId]
    if (edit !== undefined) return edit
    // show what is already saved for this month so it is clear it exists
    const saved = data.balances.find((b) => b.accountId === accountId && b.month === month)
    return saved === undefined ? '' : String(saved.amount)
  }

  function contributionValueOf(accountId: string): string {
    const edit = contributions[accountId]
    if (edit !== undefined) return edit
    const saved = data.balances.find((b) => b.accountId === accountId && b.month === month)
    if (saved?.contribution) return String(saved.contribution)
    const account = data.accounts.find((a) => a.id === accountId)
    if (!account || !isPerformanceAccount(account)) return ''
    const suggestion = suggestedContribution(data, month, account.id)
    if (suggestion <= 0) return ''
    return String(suggestion)
  }

  function withdrawalValueOf(accountId: string): string {
    const edit = withdrawals[accountId]
    if (edit !== undefined) return edit
    const saved = data.balances.find((b) => b.accountId === accountId && b.month === month)
    if (saved?.withdrawal) return String(saved.withdrawal)
    const account = data.accounts.find((a) => a.id === accountId)
    if (!account || !isPerformanceAccount(account) || account.bucket !== 'spending') return ''
    const suggestion = suggestedWithdrawal(data, month, account.id)
    if (suggestion <= 0) return ''
    return String(suggestion)
  }

  function save() {
    if (!/^\d{4}-\d{2}$/.test(month)) return
    for (const update of updates) dispatch({ type: 'setBalance', ...update })
    setEdits({})
    setContributions({})
    setWithdrawals({})
    setSaved(`Disimpan ${updates.length} akaun untuk ${formatMonth(month)}.`)
  }

  if (active.length === 0) {
    return (
      <>
        <PageTitle title="Kemas kini baki" note="Isi baki akhir bulan. Akaun Pelaburan dan Simpanan diutamakan." />
        <div className="flex flex-col items-center gap-2 p-6">
          <span className="text-base text-[var(--muted)]">Tiada akaun lagi.</span>
          <Link to="/accounts">Tambah akaun</Link>
        </div>
      </>
    )
  }

  return (
    <>
      <PageTitle title="Kemas kini baki" note="Isi baki akhir bulan. Akaun Pelaburan dan Simpanan diutamakan." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="inline-flex w-full items-center gap-2 text-sm text-[var(--text)]">Bulan
          <Input type="month" aria-label="Bulan" value={month} onChange={(e) => changeMonth(e.target.value)} className="w-[220px] max-w-full" />
          <MonthStep month={month} onChange={changeMonth} />
        </label>
      </div>

      <Section
        title="Baki bulanan"
        action={
          <Button size="lg" onClick={save} disabled={!month || updates.length === 0}>
            <Save size={14} /> Simpan
          </Button>
        }
      >
        <div className="columns-1 gap-4 lg:columns-2 xl:columns-3 2xl:columns-4">
          {active.map((account) => {
            const breakdown = withdrawalBreakdown(data, month, account.id)
            return (
            <div key={account.id} className="mb-4 break-inside-avoid">
              <Card>
                <div className="flex h-full flex-col justify-between gap-3">
                  <div className="balance-card-row flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <label htmlFor={`balance-${account.id}`} className="block truncate text-base">
                        {account.name}
                      </label>
                      <span className="block break-words text-sm text-[var(--muted)]">
                        {data.balances.some(
                          (b) => b.accountId === account.id && b.month <= prevMonth(month),
                        )
                          ? <>Bulan lepas: <span data-money>{formatRM(accountValue(data, account, prevMonth(month)))}</span></>
                          : 'Belum ada baki sebelum ini'}
                      </span>
                    </div>
                    <Input
                      id={`balance-${account.id}`}
                      type="number"
                      min="0"
                      value={valueOf(account.id)}
                      onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
                      placeholder="Baki baru"
                      className="w-[140px] shrink-0 text-right"
                    />
                  </div>
                  {isPerformanceAccount(account) && valueOf(account.id) === '' && (contributionValueOf(account.id) !== '' || withdrawalValueOf(account.id) !== '') && (
                    <p className="text-xs text-[var(--warning)]">
                      Isi Baki baru untuk simpan modal atau pengeluaran bulan ini.
                    </p>
                  )}
                  {isPerformanceAccount(account) && (
                    <div className="flex flex-col gap-2">
                      <label htmlFor={`contribution-${account.id}`} className="text-xs text-[var(--muted)]">
                        Modal ditambah untuk {account.name}
                      </label>
                      <Input
                        id={`contribution-${account.id}`}
                        type="number"
                        min="0"
                        value={contributionValueOf(account.id)}
                        onChange={(e) => setContributions({ ...contributions, [account.id]: e.target.value })}
                        placeholder="Contoh: 1,000"
                        className="contribution-input w-full max-w-none"
                      />
                      <label htmlFor={`withdrawal-${account.id}`} className="text-xs text-[var(--muted)]">
                        Wang dikeluarkan dari {account.name}
                      </label>
                      <Input
                        id={`withdrawal-${account.id}`}
                        type="number"
                        min="0"
                        value={withdrawalValueOf(account.id)}
                        onChange={(e) => setWithdrawals({ ...withdrawals, [account.id]: e.target.value })}
                        placeholder="Contoh: 300"
                        className="withdrawal-input w-full max-w-none"
                      />
                      {isPerformanceAccount(account) && account.bucket === 'spending' && suggestedWithdrawal(data, month, account.id) > 0 && (
                        <span className="text-xs text-[var(--muted)]">
                          Belanja {formatRM(breakdown.expenses)} + pindahan keluar {formatRM(breakdown.transfers)} = {formatRM(suggestedWithdrawal(data, month, account.id))}
                        </span>
                      )}
                      {isPerformanceAccount(account) && suggestedContribution(data, month, account.id) > 0 && (
                        <span className="text-xs text-[var(--muted)]">
                          Cadangan (pindahan masuk): {formatRM(suggestedContribution(data, month, account.id))}
                        </span>
                      )}
                      {isPerformanceAccount(account) && duplicateWarning(data, month, account.id) && (
                        <span className="text-xs text-[var(--warning)]">
                          {duplicateWarning(data, month, account.id)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            </div>
            )
          })}
          </div>
      </Section>

      {saved && <p className="mt-3 text-right text-sm text-[var(--accent)]">{saved}</p>}
    </>
  )
}
