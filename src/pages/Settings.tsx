import { useState } from 'react'
import { AlertDialog, Button, Card, Flex, Heading, Text, TextField } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import type { HartaData } from '../data/types'
import { downloadJson, downloadText, parseImport } from '../lib/backup'
import { fetchGold, isStale } from '../lib/gold'
import { balancesCsv } from '../lib/csv'
import { dateOf } from '../lib/months'

function Label({ children }: { children: string }) {
  return (
    <Text size="1" color="gray" weight="medium" style={{ textTransform: 'uppercase', letterSpacing: '0.14em' }}>
      {children}
    </Text>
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
      <Heading as="h1" size="5" mb="3">
        Tetapan
      </Heading>

      <Card mb="4">
        <Label>Harga emas</Label>
        {goldPerGram === null ? (
          <Text as="p" size="2" color="gray">
            Belum ada harga emas.
          </Text>
        ) : (
          <>
            <Heading size="5" className="num" mt="1">
              RM {goldPerGram.toFixed(2)}
              <Text size="1" color="gray" weight="regular">
                {' '}
                / gram
              </Text>
            </Heading>
            <Text as="p" size="2" color="gray">
              {goldFetchedAt ? new Date(goldFetchedAt).toLocaleString('ms-MY') : '-'}
              {isStale(goldFetchedAt, new Date()) ? ' · dah lama, elok ambil semula' : ''}
            </Text>
          </>
        )}
        <Button variant="soft" onClick={refreshGold} disabled={busy}>
          {busy ? 'Mengambil...' : 'Ambil semula'}
        </Button>
        {goldError && (
          <Text as="p" size="2" color="red">
            {goldError}
          </Text>
        )}
      </Card>

      <Card mb="4">
        <Label>Kitaran gaji</Label>
        <Text as="p" size="2" color="gray">
          Tarikh gaji masuk. Belanja dan bajet dikira dari tarikh ini ke sehari sebelum bulan
          berikutnya. Kekayaan kekal ikut bulan kalendar.
        </Text>
        <Flex align="center" gap="3" mt="3">
          <TextField.Root
            type="number"
            min="1"
            max="31"
            value={String(data.settings.payDay)}
            onChange={(e) => {
              const day = Number(e.target.value)
              if (!Number.isInteger(day) || day < 1 || day > 31) return
              dispatch({ type: 'updateSettings', patch: { payDay: day } })
            }}
            style={{ width: 90, textAlign: 'center' }}
          />
          <Text size="1" color="gray">
            hari dalam bulan
          </Text>
        </Flex>
      </Card>

      <Card>
        <Label>Sandaran</Label>
        <Text as="p" size="2" color="gray">
          Data disimpan dalam MySQL. Sandaran database guna <code>mysqldump</code>, atau muat turun
          fail <code>json</code> di sini.
        </Text>
        <Flex gap="3" wrap="wrap" mt="3">
          <Button onClick={exportData}>Eksport JSON</Button>
          <Button variant="soft" onClick={exportCsv}>
            Eksport CSV
          </Button>
          <Button variant="soft" asChild>
            <label style={{ cursor: 'pointer' }}>
              Import fail
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void importData(file)
                  e.target.value = ''
                }}
              />
            </label>
          </Button>
        </Flex>
        {notice && (
          <Text as="p" size="2" color="jade">
            {notice}
          </Text>
        )}
        {error && (
          <Text as="p" size="2" color="red">
            {error}
          </Text>
        )}
        <Text as="p" size="1" color="gray" mb="0">
          Eksport terakhir:{' '}
          {data.settings.lastExportAt
            ? new Date(data.settings.lastExportAt).toLocaleString('ms-MY')
            : 'belum pernah'}
        </Text>
      </Card>

      <AlertDialog.Root open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialog.Content maxWidth="440px">
          <AlertDialog.Title>Ganti semua data?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Kandungan fail sandaran akan menggantikan semua akaun, baki, belanja dan tetapan
            sekarang. Salinan data sekarang dimuat turun dahulu.
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray">
                Batal
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button color="red" onClick={applyImport}>
                Ganti data
              </Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </>
  )
}
