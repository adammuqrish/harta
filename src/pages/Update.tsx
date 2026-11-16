import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Flex, Heading, Separator, Text, TextField } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { Account, HartaData } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import Dot from '../components/Dot'

function prefill(data: HartaData, account: Account, month: string): string {
  const exact = data.balances.find((b) => b.accountId === account.id && b.month === month)
  if (exact) return String(exact.amount)
  const previous = prevMonth(month)
  const hasHistory = data.balances.some((b) => b.accountId === account.id && b.month <= previous)
  return hasHistory ? String(accountValue(data, account, previous)) : ''
}

export default function Update() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const active = data.accounts.filter((a) => a.archivedAt === null)

  function changeMonth(next: string) {
    setMonth(next)
    setEdits({})
    setSaved(null)
  }

  function valueOf(account: Account): string {
    const edit = edits[account.id]
    return edit !== undefined ? edit : prefill(data, account, month)
  }

  function save() {
    if (!/^\d{4}-\d{2}$/.test(month)) return
    for (const account of active) {
      const amount = parseAmount(valueOf(account))
      if (amount === null) continue
      dispatch({ type: 'setBalance', accountId: account.id, month, amount })
    }
    setEdits({})
    setSaved(`Disimpan untuk ${formatMonth(month)}.`)
  }

  if (active.length === 0) {
    return (
      <Flex direction="column" align="center" gap="2" p="6">
        <Text color="gray">Tiada akaun lagi.</Text>
        <Link to="/accounts">Tambah akaun</Link>
      </Flex>
    )
  }

  return (
    <>
      <Heading as="h1" size="7" mb="2">
        Kemas kini baki
      </Heading>
      <Text as="p" size="3" color="gray" mb="4">
        Taip jumlah dalam setiap akaun hari ini, kemudian tekan Simpan. Itu sahaja.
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
            <Flex direction="column" gap="2" className="list-row">
              <Flex gap="2" align="center">
                <Dot category={account.category} />
                <Text size="3">{account.name}</Text>
              </Flex>
              <TextField.Root
                type="number"
                min="0"
                size="3"
                value={valueOf(account)}
                onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
                placeholder="0.00"
                style={{ width: '100%', textAlign: 'right', fontSize: '1.15rem' }}
              />
            </Flex>
          </div>
        ))}
      </Card>

      <Button size="4" onClick={save} disabled={!month} style={{ width: '100%', marginTop: 20 }}>
        Simpan baki {formatMonth(month)}
      </Button>

      {saved && (
        <Text as="p" size="3" color="jade" align="center" mt="3">
          {saved}
        </Text>
      )}
    </>
  )
}
