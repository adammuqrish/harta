import { describe, expect, it } from 'vitest'
import { parseEastspring, parsePrincipal } from './funds.js'

const eastspringHtml = `
  <td>E83R</td>
  <td>Eastspring Investments Islamic E-Duit Fund</td>
  <td>Islamic money market</td>
  <td>1.0352 2026/11/12</td>
  <td>0.0001 + 0.0097%</td>
  <td>E26R</td>
  <td>Eastspring Investments Islamic Income Fund</td>
  <td>Islamic money market</td>
  <td>0.5850 2026/11/12</td>
  <td>0.0001 + 0.0171%</td>
`

const principalHtml = `
  Date
  NAV
  Fund change
  Fund Change Percent
  12-11-2026
  1.0000
  0.0000
  0.00 %
  11-11-2026
  1.0000
  0.0000
  0.00 %
  Period
  Gross (Sen/ Unit)
  Annualised Yield (%)
  Net Asset Value Before (RM)
  Net Asset Value After (RM)
  12-11-2026
  0.0086
  3.18
  1.0000
  1.0000
`

describe('parseEastspring', () => {
  it('reads the NAV row for the fund code', () => {
    const row = parseEastspring(eastspringHtml, 'E83R')
    expect(row).toEqual({ nav: 1.0352, date: '2026-11-12', changePct: 0.0097 })
  })

  it('picks the right fund when two codes share a page', () => {
    expect(parseEastspring(eastspringHtml, 'E26R')?.nav).toBe(0.585)
  })

  it('returns null when the code is absent', () => {
    expect(parseEastspring(eastspringHtml, 'XXXX')).toBeNull()
  })
})

describe('parsePrincipal', () => {
  it('reads the latest NAV and the annualised yield', () => {
    expect(parsePrincipal(principalHtml)).toEqual({ nav: 1, date: '2026-11-12', yieldPct: 3.18 })
  })

  it('returns null when the page has no table', () => {
    expect(parsePrincipal('<html></html>')).toBeNull()
  })
})
