import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Flex, Heading, Separator, Text, TextField } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import { parseAmount } from '../lib/amounts'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import { formatRM } from '../lib/money'
import { isPerformanceAccount } from '../lib/performance'

export default function Update() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [contributions, setContributions] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const active = data.accounts.filter((a) => a.archivedAt === null)
  const typed = Object.values(edits).filter((value) => parseAmount(value) !== null).length

  function changeMonth(next: string) {
    if (next === '') return
    setMonth(next)
    setEdits({})
    setContributions({})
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

  function save() {
    if (!/^\d{4}-\d{2}$/.test(month)) return
    let count = 0
    for (const account of active) {
      const raw = edits[account.id]
      // an untouched account keeps last month's balance through carry forward
      if (raw === undefined) continue
      const amount = parseAmount(raw)
      if (amount === null) continue
      const contribution = isPerformanceAccount(account)
        ? (parseAmount(contributions[account.id] ?? '') ?? 0)
        : undefined
      dispatch({
        type: 'setBalance',
        accountId: account.id,
        month,
        amount,
        ...(contribution !== undefined ? { contribution } : {}),
      })
      count += 1
    }
    setEdits({})
    setContributions({})
    setSaved(`Disimpan ${count} akaun untuk ${formatMonth(month)}.`)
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
      <Heading as="h1" size="7" mb="2">
        Kemas kini baki
      </Heading>
      <div className="rule" aria-hidden="true" style={{ marginBottom: 16 }} />
      <Text as="p" size="3" color="gray" mb="4">
        Taip baki baru untuk akaun yang berubah. Yang tak diisi kekal macam bulan lepas.
      </Text>

      <Text as="label" size="2" color="gray" style={{ display: 'block', marginBottom: 16 }}>
        Bulan
        <TextField.Root
          type="month"
          size="3"
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          style={{ marginTop: 6 }}
        />
      </Text>

      <Card>
        {active.map((account, index) => (
          <div key={account.id}>
            {index > 0 && <Separator size="4" />}
            <div className="balance-row">
              <Flex direction="column" gap="1">
                <Text size="3">{account.name}</Text>
                <Text size="2" color="gray">
                  {data.balances.some(
                    (b) => b.accountId === account.id && b.month <= prevMonth(month),
                  )
                    ? `Bulan lepas: ${formatRM(accountValue(data, account, prevMonth(month)))}`
                    : 'Belum ada baki sebelum ini'}
                </Text>
              </Flex>
              <Flex direction="column" gap="2">
                <TextField.Root
                  type="number"
                  min="0"
                  size="3"
                  value={valueOf(account.id)}
                  onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
                  placeholder="Baki baru"
                  style={{ width: '100%', textAlign: 'right', fontSize: '1.15rem' }}
                />
                {isPerformanceAccount(account) && (
                  <TextField.Root
                    type="number"
                    min="0"
                    size="2"
                    value={contributionValueOf(account.id)}
                    onChange={(e) => setContributions({ ...contributions, [account.id]: e.target.value })}
                    placeholder="Modal ditambah (pilihan)"
                    style={{ width: '100%', textAlign: 'right' }}
                  />
                )}
              </Flex>
            </div>
          </div>
        ))}
      </Card>

      <Button
        size="4"
        onClick={save}
        disabled={!month || typed === 0}
        style={{ width: '100%', marginTop: 20 }}
      >
        {typed === 0 ? 'Taip baki dahulu' : `Simpan ${typed} akaun`}
      </Button>

      {saved && (
        <Text as="p" size="3" color="jade" align="center" mt="3">
          {saved}
        </Text>
      )}
    </>
  )
}
