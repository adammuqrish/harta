import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { shouldWarnBackup } from '../lib/backup'

export default function BackupBanner() {
  const { data } = useHarta()
  if (!shouldWarnBackup(data.settings.lastExportAt, new Date())) return null
  return (
    <div className="banner">
      Sudah lama tak sandarkan data. <Link to="/settings">Eksport sekarang</Link>.
    </div>
  )
}
