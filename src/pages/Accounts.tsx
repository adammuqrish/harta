import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import type { Account, Category } from '../data/types'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'

interface Form {
  id: string | null
  name: string
  category: Category
  liquid: boolean
  zakat: boolean
}

const BLANK: Form = { id: null, name: '', category: 'cash', liquid: true, zakat: true }

export default function Accounts() {
  const { data, dispatch } = useHarta()
  const [form, setForm] = useState<Form>(BLANK)
  const [open, setOpen] = useState(false)
  const month = latestMonth(data) ?? monthOf(new Date())

  const active = data.accounts.filter((a) => a.archivedAt === null)
  const archived = data.accounts.filter((a) => a.archivedAt !== null)

  function pickCategory(category: Category) {
    setForm({ ...form, category, liquid: category === 'cash', zakat: category !== 'debt' })
  }

  function backfill(account: Account) {
    const anchor = latestMonth(data)
    if (anchor === null) return
    const answer = prompt(
      `Baki ${account.name} pada ${formatMonth(anchor)}?\nKosongkan kalau akaun ini betul-betul baru bulan ini.`,
    )
    const amount = answer === null ? null : parseAmount(answer)
    if (amount === null) return
    dispatch({ type: 'setBalance', accountId: account.id, month: anchor, amount })
  }

  function submit() {
    const name = form.name.trim()
    if (!name) return
    if (form.id === null) {
      const account: Account = {
        id: crypto.randomUUID(),
        name,
        category: form.category,
        liquid: form.liquid,
        zakat: form.zakat,
        archivedAt: null,
      }
      dispatch({ type: 'addAccount', account })
      backfill(account)
    } else {
      const existing = data.accounts.find((a) => a.id === form.id)
      if (!existing) return
      dispatch({
        type: 'updateAccount',
        account: {
          ...existing,
          name,
          category: form.category,
          liquid: form.liquid,
          zakat: form.zakat,
        },
      })
    }
    setForm(BLANK)
    setOpen(false)
  }

  function edit(account: Account) {
    setForm({
      id: account.id,
      name: account.name,
      category: account.category,
      liquid: account.liquid,
      zakat: account.zakat,
    })
    setOpen(true)
  }

  function archive(account: Account) {
    if (!confirm(`Arkibkan ${account.name}? Baki lama kekal dalam sejarah.`)) return
    dispatch({ type: 'archiveAccount', id: account.id, month: monthOf(new Date()) })
  }

  function archiveEditing() {
    const account = data.accounts.find((a) => a.id === form.id)
    if (!account) return
    archive(account)
    setForm(BLANK)
    setOpen(false)
  }

  return (
    <>
      <div className="inline" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Akaun</h1>
        <div className="inline">
          <Link className="muted" to="/produk">
            Produk
          </Link>
          <button
            className="btn-primary"
            onClick={() => {
              setForm(BLANK)
              setOpen(!open)
            }}
          >
            {open ? 'Tutup' : 'Tambah'}
          </button>
        </div>
      </div>

      {open && (
        <div className="card">
          <h2>{form.id === null ? 'Akaun baru' : 'Ubah akaun'}</h2>
          <div className="stack">
            <label className="label">
              Nama
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: ASB"
                autoFocus
              />
            </label>
            <label className="label">
              Kategori
              <select value={form.category} onChange={(e) => pickCategory(e.target.value as Category)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline">
              <input
                type="checkbox"
                checked={form.liquid}
                onChange={(e) => setForm({ ...form, liquid: e.target.checked })}
              />
              <span>Duit boleh cair</span>
            </label>
            <label className="inline">
              <input
                type="checkbox"
                checked={form.zakat}
                onChange={(e) => setForm({ ...form, zakat: e.target.checked })}
              />
              <span>Dikira dalam zakat</span>
            </label>
            <button className="btn-primary" onClick={submit} disabled={!form.name.trim()}>
              {form.id === null ? 'Tambah akaun' : 'Simpan'}
            </button>
            {form.id !== null && (
              <div className="inline" style={{ justifyContent: 'space-between' }}>
                <button className="btn-ghost" onClick={archiveEditing}>
                  Arkib akaun ini
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => {
                    setForm(BLANK)
                    setOpen(false)
                  }}
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {CATEGORIES.map((category) => {
        const accounts = active.filter((a) => a.category === category)
        if (accounts.length === 0) return null
        return (
          <div key={category}>
            <div className="section-title">{CATEGORY_LABEL[category]}</div>
            {accounts.map((account) => (
              <div key={account.id}>
                <div className="li">
                  <span className={`dot ${account.category}`} />
                  <button className="rowbtn" onClick={() => edit(account)}>
                    <span className="name">{account.name}</span>
                    <span className="amt">{formatRM(accountValue(data, account, month))}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      })}

      {active.length === 0 && (
        <div className="card empty muted">Belum ada akaun. Tekan Tambah.</div>
      )}

      <details className="card">
        <summary className="muted">Cara tahu nombor yang betul</summary>
        <div className="stack" style={{ marginTop: 10 }}>
          <p className="muted" style={{ margin: 0 }}>
            <strong>KWSP</strong> — buka i-Akaun, tab Simpanan. Ambil jumlah simpanan pekerja dan
            majikan, bukan hanya caruman bulan ini.
          </p>
          <p className="muted" style={{ margin: 0 }}>
            <strong>ASNB / ASB</strong> — buka myASNB, ambil Jumlah Pelaburan (bukan keuntungan
            tahun itu).
          </p>
          <p className="muted" style={{ margin: 0 }}>
            <strong>Tunai dan e-dompet</strong> — baki dalam app bank, Versa, ShopeePay Money+, TNG
            GO+ pada hari yang sama setiap bulan.
          </p>
          <p className="muted" style={{ margin: 0 }}>
            <strong>Hutang</strong> — baki pinjaman yang tinggal, bukan jumlah asal. Ambil dari
            penyata bulanan.
          </p>
        </div>
      </details>

      {archived.length > 0 && (
        <>
          <div className="section-title">Diarkib</div>
          {archived.map((account) => (
            <div className="li" key={account.id}>
              <span className="dot" style={{ background: 'var(--muted)' }} />
              <span className="name muted">
                {account.name} · {account.archivedAt}
              </span>
              <button
                className="btn-ghost"
                onClick={() =>
                  dispatch({ type: 'updateAccount', account: { ...account, archivedAt: null } })
                }
              >
                Buka semula
              </button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
