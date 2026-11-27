import { useState } from 'react'
import { AlertDialog, Button as RadixButton, Flex, Heading, Text } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { HartaData } from '../data/types'
import { downloadJson, downloadText, parseImport } from '../lib/backup'
import { fetchGold, isStale } from '../lib/gold'
import { balancesCsv } from '../lib/csv'
import { dateOf } from '../lib/months'
import { Download } from 'lucide-react'
import { PageTitle, Card, Button } from '../components/ui'

function Label({ children }: { children: string }) {
  return (
    <Flex align="center" gap="3">
      <div className="rule-sm" aria-hidden="true" />
      <Text size="2" color="gray" weight="medium">
        {children}
      </Text>
    </Flex>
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
      const { goldPerGram, fetchedAt } = await fetchGold()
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
      <PageTitle title="Tetapan" note="Harga emas dan salinan data." />

      <div className="flex flex-wrap gap-4">
      <Card className="w-full self-start md:w-[calc(50%-0.5rem)]">
        <div className="space-y-3">
          <Label>Harga emas</Label>
          {goldPerGram === null ? (
            <Text as="p" size="2" color="gray" className="leading-relaxed">
              Belum ada harga emas.
            </Text>
          ) : (
            <>
              <Heading size="5" className="num">
                RM {goldPerGram.toFixed(2)}
                <Text size="1" color="gray" weight="regular">
                  {' '}
                  / gram
                </Text>
              </Heading>
              <Text as="p" size="2" color="gray" className="leading-relaxed">
                {goldFetchedAt ? new Date(goldFetchedAt).toLocaleString('ms-MY') : '-'}
                {isStale(goldFetchedAt, new Date()) ? ' · dah lama, elok ambil semula' : ''}
              </Text>
            </>
          )}
          <Button tone="secondary" onClick={refreshGold} disabled={busy}>
            {busy ? 'Mengambil...' : 'Ambil semula'}
          </Button>
          {goldError && (
            <Text as="p" size="2" color="red" className="leading-relaxed">
              {goldError}
            </Text>
          )}
        </div>
      </Card>

      <Card className="w-full self-start md:w-[calc(50%-0.5rem)]">
        <div className="space-y-3">
          <Label>Sandaran</Label>
          <Text as="p" size="2" color="gray" className="leading-relaxed">
            Data disimpan di komputer ini. Muat turun salinan di sini bila-bila masa.
          </Text>
          <Flex gap="3" wrap="wrap">
            <Button onClick={exportData}>
              <Flex gap="2" align="center">
                <Download size={16} />
                Eksport JSON
              </Flex>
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
          </Flex>
          {notice && (
            <Text as="p" size="2" color="jade" className="leading-relaxed">
              {notice}
            </Text>
          )}
          {error && (
            <Text as="p" size="2" color="red" className="leading-relaxed">
              {error}
            </Text>
          )}
          <Text as="p" size="1" color="gray" mb="0" className="leading-relaxed">
            Eksport terakhir:{' '}
            {data.settings.lastExportAt
              ? new Date(data.settings.lastExportAt).toLocaleString('ms-MY')
              : 'belum pernah'}
          </Text>
        </div>
      </Card>
      </div>

      <AlertDialog.Root open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialog.Content maxWidth="440px">
          <AlertDialog.Title>Ganti semua data?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Kandungan fail sandaran akan menggantikan semua akaun, baki, belanja dan tetapan
            sekarang. Salinan data sekarang dimuat turun dahulu.
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel>
              <RadixButton variant="soft" color="gray">
                Batal
              </RadixButton>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <RadixButton color="red" onClick={applyImport}>
                Ganti data
              </RadixButton>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </>
  )
}



