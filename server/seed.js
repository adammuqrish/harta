import { readFileSync } from 'node:fs'
import { pool } from './db.js'
import { writeData } from './repo.js'
import { validatePayload } from '../shared/schema.js'
import { seedBlocked } from './seed-guard.js'

const data = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'))
const problem = validatePayload(data)
if (problem !== null) {
  console.error(`seed ditolak: ${problem}`)
  process.exit(1)
}

const [[counts]] = await pool.query(
  'select (select count(*) from accounts) as accounts, (select count(*) from transactions) as transactions',
)
if (seedBlocked(counts, process.argv.slice(2))) {
  console.error(
    `seed dibatalkan: pangkalan data dah ada ${counts.accounts} akaun dan ${counts.transactions} transaksi. Seed akan padam semua data sedia ada. ` +
      'Kalau memang nak tulis ganti, jalankan: npm run seed -- --force',
  )
  await pool.end()
  process.exit(1)
}

await writeData(data)
const [rows] = await pool.query('select count(*) as accounts from accounts')
console.log(`seed selesai: ${rows[0].accounts} akaun dimasukkan`)
await pool.end()
