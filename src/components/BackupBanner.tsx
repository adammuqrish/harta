import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { shouldWarnBackup } from '../lib/backup'
import { Alert } from './ui'

export default function BackupBanner() {
  const { data } = useHarta()
  if (!shouldWarnBackup(data.settings.lastExportAt, new Date())) return null

  return (
    <Alert tone="warning" role="status" className="mb-3">
      Sudah lama tak buat salinan data.{' '}
      <Link to="/settings" className="font-medium underline">
        Buat salinan
      </Link>
      .
    </Alert>
  )
}
