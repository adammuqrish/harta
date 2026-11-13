import { useState } from 'react'
import { readRaw, useHarta } from '../data/store'
import { downloadText, parseImport } from '../lib/backup'

export default function Recover() {
  const { dispatch, markRecovered } = useHarta()
  const [error, setError] = useState<string | null>(null)

  function downloadRaw() {
    const raw = readRaw()
    if (raw === null) return
    downloadText(raw, 'harta-mentah.json')
  }

  async function importBackup(file: File) {
    try {
      const imported = parseImport(await file.text())
      dispatch({ type: 'replaceAll', data: imported })
      markRecovered()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fail tidak dapat dibaca.')
    }
  }

  return (
    <div className="wrap">
      <div className="banner">
        <strong>Data dalam browser ini tak dapat dibaca.</strong>
        <p>
          Jangan tambah akaun baru. Muat turun salinan mentah dulu, kemudian import fail sandaran
          terakhir kalau ada.
        </p>
      </div>
      <div className="card">
        <div className="inline">
          <button className="btn-primary" onClick={downloadRaw}>
            Muat turun data mentah
          </button>
          <label className="inline">
            <span className="muted">Import fail sandaran</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importBackup(file)
                e.target.value = ''
              }}
            />
          </label>
        </div>
        {error && <p className="bad">{error}</p>}
      </div>
    </div>
  )
}
