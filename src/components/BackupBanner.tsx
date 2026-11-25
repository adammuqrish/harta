import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { shouldWarnBackup } from '../lib/backup'

export default function BackupBanner() {
  const { data } = useHarta()
  if (!shouldWarnBackup(data.settings.lastExportAt, new Date())) return null

  return (
    <div className="mb-3 rounded-[var(--radius-btn)] border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
      Sudah lama tak buat salinan data.{' '}
      <Link to="/settings" className="font-medium underline">
        Buat salinan
      </Link>
      .
    </div>
  )
}
