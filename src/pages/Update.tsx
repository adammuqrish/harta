import { useEffect, useState } from 'react'
import { Flex, Text, TextField } from '@radix-ui/themes'
import { Link } from 'react-router-dom'
import { Save } from 'lucide-react'
import { useHarta } from '../data/store'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import { formatRM } from '../lib/money'
import { isPerformanceAccount } from '../lib/performance'
import { balanceUpdatesToSave } from '../lib/update-plan'
import { suggestedWithdrawal } from '../lib/withdrawal-suggestion'
import { Button, PageTitle, Card, Section } from '../components/ui'

export default function Update() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [contributions, setContributions] = useState<Record<string, string>>({})
  const [withdrawals, setWithdrawals] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const active = data.accounts.filter((a) => a.archivedAt === null)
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
    return saved?.contribution ? String(saved.contribution) : ''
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
      <Flex direction="column" align="center" gap="2" p="6">
        <Text size="3" color="gray">
          Tiada akaun lagi.
        </Text>
        <Link to="/accounts">Tambah akaun</Link>
      </Flex>
    )
  }

  return (
    <>
      <PageTitle title="Kemas kini baki" note="Taip baki baru untuk akaun yang berubah." />
      <div className="mb-4">
        <TextField.Root type="month" value={month} onChange={(e) => changeMonth(e.target.value)} className="w-[220px]" />
      </div>

      <Section
        title="Baki bulanan"
        action={
          <Button size="lg" onClick={save} disabled={!month || updates.length === 0}>
            <Save size={14} /> Simpan
          </Button>
        }
      >
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {active.map((account) => (
              <Card key={account.id}>
                <div className="flex h-full flex-col justify-between gap-3">
                  <div className="balance-card-row flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Text as="label" size="3" htmlFor={`balance-${account.id}`} className="block truncate">
                        {account.name}
                      </Text>
                      <Text size="2" color="gray" className="block break-words">
                        {data.balances.some(
                          (b) => b.accountId === account.id && b.month <= prevMonth(month),
                        )
                          ? <>Bulan lepas: <span data-money>{formatRM(accountValue(data, account, prevMonth(month)))}</span></>
                          : 'Belum ada baki sebelum ini'}
                      </Text>
                    </div>
                    <TextField.Root
                      id={`balance-${account.id}`}
                      type="number"
                      min="0"
                      size="2"
                      value={valueOf(account.id)}
                      onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
                      placeholder="Baki baru"
                      className="w-[140px] shrink-0 [&_input]:text-right"
                    />
                  </div>
                  {isPerformanceAccount(account) && (
                    <div className="flex flex-col gap-2">
                      <Text as="label" size="1" color="gray" htmlFor={`contribution-${account.id}`}>
                        Modal ditambah untuk {account.name}
                      </Text>
                      <TextField.Root
                        id={`contribution-${account.id}`}
                        type="number"
                        min="0"
                        size="2"
                        value={contributionValueOf(account.id)}
                        onChange={(e) => setContributions({ ...contributions, [account.id]: e.target.value })}
                        placeholder="Contoh: 1,000"
                        className="contribution-input w-full max-w-none"
                      />
                      <Text as="label" size="1" color="gray" htmlFor={`withdrawal-${account.id}`}>
                        Wang ditarik untuk {account.name}
                      </Text>
                      <TextField.Root
                        id={`withdrawal-${account.id}`}
                        type="number"
                        min="0"
                        size="2"
                        value={withdrawalValueOf(account.id)}
                        onChange={(e) => setWithdrawals({ ...withdrawals, [account.id]: e.target.value })}
                        placeholder="Contoh: 300"
                        className="withdrawal-input w-full max-w-none"
                      />
                      {isPerformanceAccount(account) && account.bucket === 'spending' && suggestedWithdrawal(data, month, account.id) > 0 && (
                        <Text size="1" color="gray">
                          Cadangan (perbelanjaan): {formatRM(suggestedWithdrawal(data, month, account.id))}
                        </Text>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
      </Section>

      {saved && <p className="mt-3 text-right text-sm text-[var(--accent)]">{saved}</p>}
    </>
  )
}


