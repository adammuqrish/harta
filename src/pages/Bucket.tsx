import { useState } from 'react'
import { Button, Flex, Text, TextField } from '@radix-ui/themes'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { BUCKETS, allocatePots, bucketAccounts, bucketTotal } from '../lib/buckets'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { PageTitle, Card } from '../components/ui'

export default function Bucket() {
  const { data, dispatch } = useHarta()
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [targetEdits, setTargetEdits] = useState<Record<string, string>>({})
  const month = latestMonth(data) ?? monthOf(new Date())
  const pots = [...(data.pots ?? [])].sort((a, b) => a.order - b.order)

  function addPot() {
    const label = name.trim()
    if (!label) return
    const amount = target.trim() === '' ? 0 : parseAmount(target)
    if (amount === null) return
    dispatch({
      type: 'addPot',
      pot: { id: crypto.randomUUID(), name: label, target: amount, order: pots.length },
    })
    setName('')
    setTarget('')
  }

  function saveTarget(potId: string) {
    const raw = targetEdits[potId]
    if (raw === undefined) return
    const amount = raw.trim() === '' ? 0 : parseAmount(raw)
    if (amount !== null) dispatch({ type: 'setPotTarget', id: potId, target: amount })
    setTargetEdits((current) => {
      const next = { ...current }
      delete next[potId]
      return next
    })
  }

  function dropOn(targetId: string) {
    const sourceId = dragId
    setDragId(null)
    if (sourceId === null || sourceId === targetId) return
    const source = pots.find((p) => p.id === sourceId)
    const target = pots.find((p) => p.id === targetId)
    if (source === undefined || target === undefined) return
    const steps = target.order - source.order
    const direction = steps > 0 ? 1 : -1
    for (let i = 0; i < Math.abs(steps); i += 1) {
      dispatch({ type: 'movePot', id: sourceId, direction })
    }
  }

  const [dragId, setDragId] = useState<string | null>(null)

  return (
    <>
      <PageTitle title="Bucket" note={`Kumpulan wang untuk ${formatMonth(month)}.`} />

      {BUCKETS.map((bucket) => {
        const accounts = bucketAccounts(data, bucket.id, month)
        const total = bucketTotal(data, bucket.id, month)
        const result = allocatePots(pots, total)

        return (
          <Card key={bucket.id} className="mb-4">
            <Flex justify="between" align="center" mb="2" wrap="wrap" gap="2">
              <span className="text-sm font-medium text-[var(--muted)]">{bucket.label}</span>
              <Text size="3" weight="bold" className="num">
                {formatRM(total)}
              </Text>
            </Flex>

            {accounts.map((account) => (
              <Flex key={account.id} justify="between" align="center" py="2">
                <Text size="3">{account.name}</Text>
                <Text size="3" className="amt">
                  {formatRM(accountValue(data, account, month))}
                </Text>
              </Flex>
            ))}

            {bucket.id === 'investment' && (
              <Text as="p" size="2" color="gray" mb="0">
                StashAway: senarai produk sahaja.
              </Text>
            )}

            {bucket.id === 'saving' && (
              <>
                <div
                  style={{
                    borderTop: '1px solid var(--gray-a5)',
                    margin: '12px 0',
                  }}
                />

                {pots.length === 0 && (
                  <Text as="p" size="2" color="gray">
                    Belum ada pot.
                  </Text>
                )}

                {result.rows.map((row, index) => (
                  <Flex
                    key={row.pot.id}
                    align="center"
                    gap="2"
                    py="2"
                    draggable
                    onDragStart={() => setDragId(row.pot.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => dropOn(row.pot.id)}
                    style={{ cursor: 'grab' }}
                  >
                    <Text size="1" color="gray" style={{ width: 18, flex: 'none' }}>
                      {index + 1}
                    </Text>
                    <Flex direction="column" style={{ flex: 1, minWidth: 0 }}>
                      <Text size="3">{row.pot.name}</Text>
                      <Text size="1" color="gray">
                        Baki {formatRM(row.balance)} · Tinggal {formatRM(row.remaining)}
                      </Text>
                      <TextField.Root
                        type="number"
                        min="0"
                        size="1"
                        aria-label={`Sasaran ${row.pot.name}`}
                        value={targetEdits[row.pot.id] ?? String(row.pot.target)}
                        onChange={(e) =>
                          setTargetEdits({ ...targetEdits, [row.pot.id]: e.target.value })
                        }
                        onBlur={() => saveTarget(row.pot.id)}
                        placeholder="Sasaran RM"
                        style={{ marginTop: 6, width: 130 }}
                      />
                    </Flex>
                    <Flex gap="1" align="center" style={{ flex: 'none', paddingRight: 4 }}>
                      <Button
                        className="min-h-8 min-w-8 rounded border border-slate-300 bg-[var(--panel)] text-[var(--text)]"
                        variant="soft"
                        size="1"
                        aria-label={`Naikkan ${row.pot.name}`}
                        disabled={index === 0}
                        onClick={() => dispatch({ type: 'movePot', id: row.pot.id, direction: -1 })}
                      >
                        <ArrowUp size={14} />
                      </Button>
                      <Button
                        className="min-h-8 min-w-8 rounded border border-slate-300 bg-[var(--panel)] text-[var(--text)]"
                        variant="soft"
                        size="1"
                        aria-label={`Turunkan ${row.pot.name}`}
                        disabled={index === pots.length - 1}
                        onClick={() => dispatch({ type: 'movePot', id: row.pot.id, direction: 1 })}
                      >
                        <ArrowDown size={14} />
                      </Button>
                      <Button
                        className="min-h-8 min-w-8 rounded border border-rose-200 bg-rose-50 text-rose-700"
                        variant="ghost"
                        size="1"
                        aria-label={`Buang ${row.pot.name}`}
                        onClick={() => dispatch({ type: 'removePot', id: row.pot.id })}
                      >
                        ×
                      </Button>
                    </Flex>
                  </Flex>
                ))}

                {result.extra > 0 && (
                  <Flex justify="between" align="center" py="2">
                    <Text size="3" weight="medium">
                      Lebihan
                    </Text>
                    <Text size="3" className="amt">
                      {formatRM(result.extra)}
                    </Text>
                  </Flex>
                )}

                <div
                  style={{
                    borderTop: '1px solid var(--gray-a5)',
                    margin: '12px 0',
                  }}
                />

                <Flex gap="2" wrap="wrap" align="end">
                  <Text as="label" size="2" color="gray" style={{ flex: 1, minWidth: 140 }}>
                    Pot baru
                    <TextField.Root
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Wang haji"
                      style={{ marginTop: 6 }}
                    />
                  </Text>
                  <Text as="label" size="2" color="gray" style={{ width: 130 }}>
                    Sasaran (RM)
                    <TextField.Root
                      type="number"
                      min="0"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                      placeholder="0.00"
                      style={{ marginTop: 6 }}
                    />
                  </Text>
                  <Button onClick={addPot} disabled={!name.trim()}>
                    <Flex gap="2" align="center">
                      <Plus size={16} />
                      Tambah pot
                    </Flex>
                  </Button>
                </Flex>
              </>
            )}
          </Card>
        )
      })}
    </>
  )
}


