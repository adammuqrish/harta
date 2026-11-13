import { describe, expect, it } from 'vitest'
import { parseEastspring, parsePrincipal } from './funds.js'

const eastspringHtml = `
  <table><tbody>
    <tr>
      <td>E83R</td>
      <td>Eastspring Investments Islamic E-Duit Fund</td>
      <td>Islamic money market</td>
      <td>1.0352 2026/11/12</td>
      <td>0.0001 + 0.0097%</td>
    </tr>
    <tr>
      <td>E26R</td>
      <td>Eastspring Investments Islamic Income Fund</td>
      <td>Islamic money market</td>
      <td>0.5850 2026/11/12</td>
      <td>0.0001 + 0.0171%</td>
    </tr>
  </tbody></table>
`

const principalHtml = `
  <table>
    <thead><tr><th>Date</th><th>NAV</th><th>Fund change</th><th>Fund Change Percent</th></tr></thead>
    <tbody>
      <tr><td>12-11-2026</td><td>1.0000</td><td>0.0000</td><td>0.00 %</td></tr>
      <tr><td>11-11-2026</td><td>1.0000</td><td>0.0000</td><td>0.00 %</td></tr>
    </tbody>
  </table>
  <table>
    <thead><tr><th>Period</th><th>Gross (Sen/ Unit)</th><th>Annualised Yield (%)</th></tr></thead>
    <tbody>
      <tr><td>12-11-2026</td><td>0.0086</td><td>3.18</td><td>1.0000</td><td>1.0000</td></tr>
    </tbody>
  </table>
`

describe('parseEastspring', () => {
  it('reads the NAV row for the fund code', () => {
    expect(parseEastspring(eastspringHtml, 'E83R')).toEqual({
      nav: 1.0352,
      date: '2026-11-12',
      changePct: 0.0097,
    })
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

  it('returns null when the NAV cell is not a number', () => {
    const broken = `
      <table><tbody>
        <tr><td>12-11-2026</td><td>N/A</td><td>0.0000</td><td>0.00 %</td></tr>
      </tbody></table>
    `
    expect(parsePrincipal(broken)).toBeNull()
  })
})
