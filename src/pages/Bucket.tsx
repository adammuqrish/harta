import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { BUCKETS, allocatePots, bucketAccounts, bucketTotal } from '../lib/buckets'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { Badge, PageTitle, Card, Divider } from '../components/ui'
import { Input } from '../components/form-controls'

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

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
      {BUCKETS.map((bucket) => {
        const accounts = bucketAccounts(data, bucket.id, month)
        const total = bucketTotal(data, bucket.id, month)
        const result = allocatePots(pots, total)
        const layoutClass = bucket.id === 'spending'
          ? 'lg:col-span-4 lg:row-start-1'
          : bucket.id === 'saving'
            ? 'lg:col-span-8 lg:row-start-1 lg:row-span-2'
            : 'lg:col-span-4 lg:row-start-2'

        return (
          <div key={bucket.id} className={layoutClass}>
          <Card>
            <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 break-words text-sm font-medium text-[var(--muted)]"><Badge tone="neutral" className="border border-[var(--line)]">{bucket.label}</Badge></span>
              <span className="min-w-0 break-words text-base font-bold tabular-nums">{formatRM(total)}</span>
            </div>

            {accounts.map((account) => (
              <div key={account.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 break-words text-base">{account.name}</span>
                <span className="min-w-0 break-words text-base tabular-nums">{formatRM(accountValue(data, account, month))}</span>
              </div>
            ))}

            {bucket.id === 'investment' && (
              <p className="text-sm text-[var(--muted)]">StashAway: senarai produk sahaja.</p>
            )}

            {bucket.id === 'saving' && (
              <>
                <Divider />

                {pots.length === 0 && (
                  <p className="text-sm text-[var(--muted)]">Belum ada pot.</p>
                )}

                {result.rows.map((row, index) => (
                  <div
                    key={row.pot.id}
                    className="flex flex-wrap cursor-grab items-center gap-2 py-2"
                    draggable
                    onDragStart={() => setDragId(row.pot.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => dropOn(row.pot.id)}
                  >
                    <span className="w-[18px] shrink-0 text-xs text-[var(--muted)]">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <span className="min-w-0 break-words text-base">{row.pot.name}</span>
                      <span data-money className="block text-xs">Baki {formatRM(row.balance)} · Tinggal {formatRM(row.remaining)}</span>
                      <label htmlFor={`pot-target-${row.pot.id}`} className="mt-2 block text-xs text-[var(--muted)]">Sasaran {row.pot.name}</label>
                      <Input
                        id={`pot-target-${row.pot.id}`}
                        type="number"
                        min="0"
                        aria-label={`Sasaran ${row.pot.name}`}
                        value={targetEdits[row.pot.id] ?? String(row.pot.target)}
                        onChange={(e) =>
                          setTargetEdits({ ...targetEdits, [row.pot.id]: e.target.value })
                        }
                        onBlur={() => saveTarget(row.pot.id)}
                        placeholder="Sasaran RM"
                        className="mt-1 w-[min(130px,100%)] min-w-[44px]"
                      />
                    </div>
                    <div className="flex shrink-0 items-center gap-1 pr-1">
                      <button
                        type="button"
                        className="ui-icon-button"
                        aria-label={`Naikkan ${row.pot.name}`}
                        disabled={index === 0}
                        onClick={() => dispatch({ type: 'movePot', id: row.pot.id, direction: -1 })}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="ui-icon-button"
                        aria-label={`Turunkan ${row.pot.name}`}
                        disabled={index === pots.length - 1}
                        onClick={() => dispatch({ type: 'movePot', id: row.pot.id, direction: 1 })}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="ui-icon-button"
                        aria-label={`Buang ${row.pot.name}`}
                        onClick={() => {
                          dispatch({ type: 'removePot', id: row.pot.id })
                          toast('Pot dibuang', {
                            action: { label: 'Batal', onClick: () => dispatch({ type: 'addPot', pot: row.pot }) },
                            duration: 15000,
                          })
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}

                {result.extra > 0 && (
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-words text-base font-medium">Lebihan</span>
                    <span className="min-w-0 break-words text-base tabular-nums">{formatRM(result.extra)}</span>
                  </div>
                )}

                <Divider />

                <div className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[140px] flex-1 text-sm text-[var(--muted)]">
                    Pot baru
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Wang haji"
                      className="mt-2"
                    />
                  </label>
                  <label className="w-[130px] text-sm text-[var(--muted)]">
                    Sasaran (RM)
                    <Input
                      type="number"
                      min="0"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                      placeholder="0.00"
                      className="mt-2"
                    />
                  </label>
                  <button type="button" onClick={addPot} disabled={!name.trim()} className="ui-button ui-button-primary min-h-11">
                    <span className="flex items-center gap-2">
                      <Plus size={16} />
                      Tambah pot
                    </span>
                  </button>
                </div>
              </>
            )}
          </Card>
          </div>
        )
      })}
      </div>
    </>
  )
}
