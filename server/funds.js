import { pool } from './db.js'

const EASTSPRING_URL = 'https://www.eastspring.com/my/funds/nav'
const PRINCIPAL_URL = 'https://www.principal.com.my/en/ecfa'

const EASTSPRING_CODE = 'E83R'
const PRINCIPAL_CODE = 'PCA'

function flatten(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

export function parseEastspring(html, code) {
  const marker = html.indexOf(`>${code}<`)
  const start = marker >= 0 ? marker : html.indexOf(code)
  if (start < 0) return null

  const window = flatten(html.slice(start, start + 3000))
  const nav = window.match(/(\d+\.\d{4})\s+(\d{4})\/(\d{2})\/(\d{2})/)
  if (!nav) return null

  const change = window.match(/([+-])\s*([\d.]+)%/)
  return {
    nav: Number(nav[1]),
    date: `${nav[2]}-${nav[3]}-${nav[4]}`,
    changePct: change ? Number(change[2]) * (change[1] === '-' ? -1 : 1) : null,
  }
}

export function parsePrincipal(html) {
  const text = flatten(html)
  const navSection = text.split('Fund Change Percent')[1]
  if (navSection === undefined) return null

  const row = navSection.match(/(\d{2})-(\d{2})-(\d{4})\s+([\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*%/)
  if (row === null) return null

  const yieldSection = text.split('Annualised Yield (%)')[1] ?? ''
  const yieldRow = yieldSection.match(/(\d{2})-(\d{2})-(\d{4})\s+([\d.]+)\s+([\d.]+)/)

  return {
    nav: Number(row[4]),
    date: `${row[3]}-${row[2]}-${row[1]}`,
    yieldPct: yieldRow ? Number(yieldRow[5]) : null,
  }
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
    const html = await fetchText(EASTSPRING_URL)
    const row = parseEastspring(html, EASTSPRING_CODE)
    if (row !== null) {
      found.push({ code: EASTSPRING_CODE, name: 'Eastspring Islamic E-Duit Fund', ...row })
    }
  } catch (error) {
    console.error('eastspring gagal:', error.message)
  }

  try {
    const html = await fetchText(PRINCIPAL_URL)
    const row = parsePrincipal(html)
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
