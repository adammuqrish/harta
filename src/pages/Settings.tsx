import { useState } from 'react'
import { Button, Flex, Text } from '@radix-ui/themes'
import { useHarta } from '../data/store'
import { downloadJson, downloadText, parseImport } from '../lib/backup'
import { fetchGold, isStale } from '../lib/gold'
import { balancesCsv } from '../lib/csv'
import { dateOf } from '../lib/months'

export default function Settings() {
  const { data, dispatch } = useHarta()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [goldError, setGoldError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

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
      const imported = parseImport(await file.text())
      if (!confirm('Ganti semua data sekarang dengan kandungan fail ini?')) return
      // keep a copy of what is about to be replaced
      downloadJson(data)
      dispatch({ type: 'replaceAll', data: imported })
      setNotice('Data diganti daripada fail sandaran.')
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fail tidak dapat dibaca.')
    }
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
      <h1>Tetapan</h1>

      <div className="card">
        <div className="micro">Harga emas</div>
        {goldPerGram === null ? (
          <Text as="p" size="2" color="gray">
            Belum ada harga emas.
          </Text>
        ) : (
          <>
            <div className="num" style={{ fontSize: '1.5rem' }}>
              RM {goldPerGram.toFixed(2)}
              <Text size="1" color="gray" weight="regular">
                {' '}
                / gram
              </Text>
            </div>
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
      </div>

      <div className="card">
        <div className="micro">Sandaran</div>
        <Text as="p" size="2" color="gray">
          Data disimpan dalam MySQL. Sandaran database guna <code>mysqldump</code>, atau muat turun
          fail <code>json</code> di sini.
        </Text>
        <Flex gap="2" wrap="wrap">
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
      </div>
    </>
  )
}
