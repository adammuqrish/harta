import { readFileSync } from 'node:fs'
import { pool } from './db.js'
import { writeData } from './repo.js'
import { validatePayload } from './validate.js'

const data = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'))
const problem = validatePayload(data)
if (problem !== null) {
  console.error(`seed ditolak: ${problem}`)
  process.exit(1)
}

await writeData(data)
const [rows] = await pool.query('select count(*) as accounts from accounts')
console.log(`seed selesai: ${rows[0].accounts} akaun dimasukkan`)
await pool.end()
