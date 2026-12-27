import { useState } from 'react'
import { useHarta } from '../data/store'
import type { HartaData } from '../data/types'
import { downloadJson, downloadText, parseImport } from '../lib/backup'
import { isStale, requestGoldRefresh } from '../lib/gold'
import { balancesCsv } from '../lib/csv'
import { dateOf } from '../lib/months'
import { Download } from 'lucide-react'
import { PageTitle, Card, Button } from '../components/ui'
import { AlertDialog } from '../components/dialog'

function Label({ children }: { children: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="rule-sm shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words text-sm font-medium text-[var(--muted)]">{children}</span>
    </div>
  )
}

export default function Settings() {
  const { data, dispatch } = useHarta()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [goldError, setGoldError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<HartaData | null>(null)

  function exportData() {
    downloadJson(data)
    dispatch({ type: 'updateSettings', patch: { lastExportAt: new Date().toISOString() } })
    setNotice('Fail sandaran dimuat turun.')
    setError(null)
  }

  function exportCsv() {
    downloadText(balancesCsv(data), `harta-${dateOf(new Date())}.csv`)
    setNotice('CSV dimuat turun. Buka dengan Excel.')
    setError(null)
  }

  async function importData(file: File) {
    try {
      setPending(parseImport(await file.text()))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fail tidak dapat dibaca.')
    }
  }

  function applyImport() {
    if (pending === null) return
    // keep a copy of what is about to be replaced
    downloadJson(data)
    dispatch({ type: 'replaceAll', data: pending })
    setPending(null)
    setNotice('Data diganti daripada fail sandaran.')
    setError(null)
  }

  async function refreshGold() {
    setBusy(true)
    try {
      const { goldPerGram, fetchedAt } = await requestGoldRefresh()
      dispatch({ type: 'updateSettings', patch: { goldPerGram, goldFetchedAt: fetchedAt } })
      setGoldError(null)
    } catch (e) {
      setGoldError(e instanceof Error ? e.message : 'Harga emas tak dapat diambil.')
    } finally {
      setBusy(false)
    }
  }

  const { goldPerGram, goldFetchedAt } = data.settings

  return (
    <>
      <PageTitle title="Tetapan" />

      <div className="flex flex-wrap gap-4">
      <Card className="w-full self-start md:w-[calc(50%-0.5rem)]">
        <div className="space-y-3">
          <Label>Harga emas</Label>
          {goldPerGram === null ? (
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              Belum ada harga emas.
            </p>
          ) : (
            <>
              <h2 className="num text-xl font-semibold">
                RM {goldPerGram.toFixed(2)}
                <span className="text-xs font-normal text-[var(--muted)]">
                  {' '}
                  / gram
                </span>
              </h2>
              <p className="flex flex-wrap gap-x-3 text-sm leading-relaxed text-[var(--muted)]">
                <span>{goldFetchedAt ? new Date(goldFetchedAt).toLocaleString('ms-MY') : '-'}</span>
                {isStale(goldFetchedAt, new Date()) && <span>dah lama, elok ambil semula</span>}
              </p>
            </>
          )}
          <Button tone="secondary" onClick={refreshGold} disabled={busy}>
            {busy ? 'Mengambil...' : 'Ambil semula'}
          </Button>
          {goldError && (
            <p className="text-sm leading-relaxed text-[var(--danger)]">
              {goldError}
            </p>
          )}
        </div>
      </Card>

      <Card className="w-full self-start md:w-[calc(50%-0.5rem)]">
        <div className="space-y-3">
          <Label>Sandaran</Label>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Data disimpan di komputer ini. Muat turun salinan di sini bila-bila masa.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={exportData}>
              <span className="inline-flex items-center gap-2">
                <Download size={16} />
                Eksport JSON
              </span>
            </Button>
            <Button tone="secondary" onClick={exportCsv}>
              Eksport CSV
            </Button>
            <label className="ui-button ui-button-secondary cursor-pointer">
              Import fail
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void importData(file)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          {notice && (
            <p className="text-sm leading-relaxed text-[var(--accent)]">
              {notice}
            </p>
          )}
          {error && (
            <p className="text-sm leading-relaxed text-[var(--danger)]">
              {error}
            </p>
          )}
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Eksport terakhir:{' '}
            {data.settings.lastExportAt
              ? new Date(data.settings.lastExportAt).toLocaleString('ms-MY')
              : 'belum pernah'}
          </p>
        </div>
      </Card>
      </div>

      <AlertDialog.Root open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialog.Content className="max-w-[440px]">
          <AlertDialog.Title>Ganti semua data?</AlertDialog.Title>
          <AlertDialog.Description className="text-sm">
            Kandungan fail sandaran akan menggantikan semua akaun, baki, belanja dan tetapan
            sekarang. Salinan data sekarang dimuat turun dahulu.
          </AlertDialog.Description>
          <div className="mt-4 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button tone="secondary">Batal</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button tone="danger" onClick={applyImport}>Ganti data</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </>
  )
}
