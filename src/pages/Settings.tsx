import { useState } from 'react'
import { useHarta } from '../data/store'
import { downloadJson, parseImport } from '../lib/backup'
import { fetchGold, isStale } from '../lib/gold'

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

  async function importData(file: File) {
    try {
      const imported = parseImport(await file.text())
      if (!confirm('Ganti semua data sekarang dengan kandungan fail ini?')) return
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
    <div className="stack">
      <div className="card">
        <h2>Harga emas</h2>
        {goldPerGram === null ? (
          <p className="muted">Belum ada harga emas.</p>
        ) : (
          <>
            <div className="big amount">RM {goldPerGram.toFixed(2)} / gram</div>
            <p className="muted">
              Diambil {goldFetchedAt ? new Date(goldFetchedAt).toLocaleString('ms-MY') : '-'}
              {isStale(goldFetchedAt, new Date()) ? ' · dah lama, elok ambil semula' : ''}
            </p>
          </>
        )}
        <button className="btn-primary" onClick={refreshGold} disabled={busy}>
          {busy ? 'Mengambil...' : 'Ambil harga emas'}
        </button>
        {goldError && <p className="bad">{goldError}</p>}
      </div>

      <div className="card">
        <h2>Sandaran</h2>
        <p className="muted">
          Data disimpan dalam browser ini sahaja. Eksport sebulan sekali dan simpan fail itu di
          tempat lain.
        </p>
        <div className="inline">
          <button className="btn-primary" onClick={exportData}>
            Eksport data
          </button>
          <label className="inline">
            <span className="muted">Import data</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importData(file)
                e.target.value = ''
              }}
            />
          </label>
        </div>
        {notice && <p className="good">{notice}</p>}
        {error && <p className="bad">{error}</p>}
        <p className="muted">
          Eksport terakhir:{' '}
          {data.settings.lastExportAt
            ? new Date(data.settings.lastExportAt).toLocaleString('ms-MY')
            : 'belum pernah'}
        </p>
      </div>
    </div>
  )
}
