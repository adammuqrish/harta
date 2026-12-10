import cors from 'cors'
import express from 'express'
import { readData, saveGoldHistory, saveGoldPrice, writeData } from './repo.js'
import { validatePayload } from '../shared/schema.js'
import { readFundPrices, refreshFundPrices } from './funds.js'
import { GOLD_FAILED, fetchGoldPrice } from './gold.js'

const PORT = Number(process.env.PORT ?? 3000)
const app = express()

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'] }))
app.use(express.json({ limit: '5mb' }))

app.get('/api/data', async (_req, res) => {
  try {
    res.json(await readData())
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Database tak dapat dibaca.' })
  }
})

app.put('/api/data', async (req, res) => {
  const problem = validatePayload(req.body)
  if (problem !== null) {
    res.status(400).json({ error: problem })
    return
  }
  try {
    const result = await writeData(req.body)
    if (result.stale) {
      res.status(409).json({ error: 'Data telah berubah di tab lain. Muat semula dulu.' })
      return
    }
    res.json({ ok: true, rev: result.rev })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Data tak dapat disimpan.' })
  }
})

app.get('/api/funds', async (_req, res) => {
  try {
    res.json(await readFundPrices())
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Harga dana tak dapat dibaca.' })
  }
})

app.post('/api/funds/refresh', async (_req, res) => {
  try {
    const found = await refreshFundPrices()
    res.json({ updated: found.length, prices: await readFundPrices() })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Harga dana tak dapat diambil.' })
  }
})

async function refreshGoldPrice() {
  const price = await fetchGoldPrice()
  await saveGoldPrice(price)
  // the history table is optional until the migration runs; keep the current price either way
  try {
    await saveGoldHistory(price)
  } catch (error) {
    console.error('rekod harga emas gagal:', error.message)
  }
  return price
}

app.post('/api/gold/refresh', async (_req, res) => {
  try {
    res.json(await refreshGoldPrice())
  } catch (error) {
    console.error(error)
    res.status(502).json({ error: GOLD_FAILED })
  }
})

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Laluan API tak wujud.' })
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`harta api: http://localhost:${PORT}`)
})

// refresh once at boot, then every six hours
refreshFundPrices().catch((error) => console.error('refresh awal gagal:', error.message))
refreshGoldPrice().catch((error) => console.error('harga emas gagal:', error.message))
setInterval(() => {
  refreshFundPrices().catch((error) => console.error('refresh berkala gagal:', error.message))
  refreshGoldPrice().catch((error) => console.error('harga emas berkala gagal:', error.message))
}, 6 * 60 * 60 * 1000)
