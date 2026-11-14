import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Flex, Heading, Separator, Text, TextField } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { Account, HartaData } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import { formatRM } from '../lib/money'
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
        <Text color="gray">Tambah akaun dahulu.</Text>
        <Link to="/accounts">Pergi ke Akaun</Link>
      </Flex>
    )
  }

  return (
    <>
      <Heading as="h1" size="5" mb="3">
        Isi Cepat
      </Heading>

      <Text as="label" size="1" color="gray" style={{ display: 'block', marginBottom: 14 }}>
        Bulan
        <TextField.Root
          type="month"
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          style={{ marginTop: 6 }}
        />
      </Text>

      <Card>
        {active.map((account, index) => (
          <div key={account.id}>
            {index > 0 && <Separator size="4" />}
            <Flex justify="between" align="center" gap="4" py="3">
              <Flex gap="2" align="center" style={{ flex: 1, minWidth: 0 }}>
                <Dot category={account.category} />
                <Text size="2">{account.name}</Text>
              </Flex>
              <Text size="1" color="gray" style={{ minWidth: 62, textAlign: 'right' }}>
                {accountValue(data, account, prevMonth(month)) > 0
                  ? formatRM(accountValue(data, account, prevMonth(month)))
                  : ''}
              </Text>
              <TextField.Root
                type="number"
                min="0"
                value={valueOf(account)}
                onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
                placeholder="0.00"
                style={{ width: 150, textAlign: 'right' }}
              />
            </Flex>
          </div>
        ))}
      </Card>

      <Flex align="center" gap="3" mt="3">
        <Button onClick={save} disabled={!month}>
          Simpan
        </Button>
        {saved && (
          <Text size="2" color="gray">
            {saved}
          </Text>
        )}
      </Flex>

      <Text as="p" size="2" color="gray" mt="3">
        Nombor kecil di tengah ialah baki bulan lepas. Medan kosong bermaksud baki itu dikekalkan.
      </Text>
    </>
  )
}
