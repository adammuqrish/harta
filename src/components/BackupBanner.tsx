import { Callout } from '@radix-ui/themes'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { shouldWarnBackup } from '../lib/backup'

export default function BackupBanner() {
  const { data } = useHarta()
  if (!shouldWarnBackup(data.settings.lastExportAt, new Date())) return null

  return (
    <Callout.Root color="amber" mb="3">
      <Callout.Text>
        Sudah lama tak buat salinan data. <Link to="/settings">Buat salinan</Link>.
      </Callout.Text>
    </Callout.Root>
  )
}
