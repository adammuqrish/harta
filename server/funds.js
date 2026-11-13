import { load } from 'cheerio'
import { pool } from './db.js'

const EASTSPRING_URL = 'https://www.eastspring.com/my/funds/nav'
const PRINCIPAL_URL = 'https://www.principal.com.my/en/ecfa'

const EASTSPRING_CODE = 'E83R'
const PRINCIPAL_CODE = 'PCA'

function cellsOf($, row) {
  return $(row)
    .find('td, th')
    .map((_, cell) => $(cell).text().replace(/\s+/g, ' ').trim())
    .get()
}

export function parseEastspring(html, code) {
  const $ = load(html)
  let result = null

  $('tr').each((_, row) => {
    if (result !== null) return
    const cells = cellsOf($, row)
    if (!cells.includes(code)) return

    const text = cells.join(' ')
    const nav = text.match(/(\d+\.\d{4})\s+(\d{4})\/(\d{2})\/(\d{2})/)
    if (nav === null) return

    const change = text.match(/([+-])\s*([\d.]+)%/)
    result = {
      nav: Number(nav[1]),
      date: `${nav[2]}-${nav[3]}-${nav[4]}`,
      changePct: change === null ? null : Number(change[2]) * (change[1] === '-' ? -1 : 1),
    }
  })

  return result
}

export function parsePrincipal(html) {
  const $ = load(html)
  let nav = null
  let yieldPct = null

  $('tr').each((_, row) => {
    const cells = cellsOf($, row)
    if (cells.length < 4) return
    if (!/^\d{2}-\d{2}-\d{4}$/.test(cells[0])) return

    if (nav === null && cells.length === 4 && cells[3].includes('%') && Number.isFinite(Number(cells[1]))) {
      nav = { value: Number(cells[1]), date: cells[0] }
      return
    }
    if (yieldPct === null && cells.length === 5 && /^\d+\.\d+$/.test(cells[1])) {
      yieldPct = Number(cells[2])
    }
  })

  if (nav === null) return null
  const [day, month, year] = nav.date.split('-')
  return { nav: nav.value, date: `${year}-${month}-${day}`, yieldPct }
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'harta-local/1.0' } })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return response.text()
}

export async function readFundPrices() {
  const [rows] = await pool.query(
    'select code, name, nav, price_date, change_pct, yield_pct, fetched_at from fund_prices order by code',
  )
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    nav: r.nav,
    date: String(r.price_date).slice(0, 10),
    changePct: r.change_pct,
    yieldPct: r.yield_pct,
    fetchedAt: new Date(r.fetched_at).toISOString(),
  }))
}

// A failed provider must not block the other one, and must not wipe yesterday's price.
export async function refreshFundPrices() {
  const found = []

  try {
    const row = parseEastspring(await fetchText(EASTSPRING_URL), EASTSPRING_CODE)
    if (row !== null) {
      found.push({ code: EASTSPRING_CODE, name: 'Eastspring Islamic E-Duit Fund', ...row })
    }
  } catch (error) {
    console.error('eastspring gagal:', error.message)
  }

  try {
    const row = parsePrincipal(await fetchText(PRINCIPAL_URL))
    if (row !== null) {
      found.push({ code: PRINCIPAL_CODE, name: 'Principal e-Cash Fund (Class A)', ...row })
    }
  } catch (error) {
    console.error('principal gagal:', error.message)
  }

  for (const fund of found) {
    await pool.query(
      `insert into fund_prices (code, name, nav, price_date, change_pct, yield_pct, fetched_at)
       values (?, ?, ?, ?, ?, ?, now())
       on duplicate key update
         name = values(name), nav = values(nav), price_date = values(price_date),
         change_pct = values(change_pct), yield_pct = values(yield_pct), fetched_at = now()`,
      [fund.code, fund.name, fund.nav, fund.date, fund.changePct ?? null, fund.yieldPct ?? null],
    )
  }

  return found
}
