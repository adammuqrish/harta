import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { shouldWarnBackup } from '../lib/backup'

export default function BackupBanner() {
  const { data } = useHarta()
  if (!shouldWarnBackup(data.settings.lastExportAt, new Date())) return null

  return (
    <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
      Sudah lama tak buat salinan data.{' '}
      <Link to="/settings" className="font-medium underline">
        Buat salinan
      </Link>
      .
    </div>
  )
}
