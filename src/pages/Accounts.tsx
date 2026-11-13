import { useState } from 'react'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import type { Account, Category } from '../data/types'

export const CATEGORY_LABEL: Record<Category, string> = {
  retirement: 'Persaraan',
  fund: 'Amanah Saham',
  cash: 'Tunai',
  debt: 'Hutang',
}

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[]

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
  const month = latestMonth(data) ?? monthOf(new Date())

  const active = data.accounts.filter((a) => a.archivedAt === null)
  const archived = data.accounts.filter((a) => a.archivedAt !== null)

  function pickCategory(category: Category) {
    setForm({
      ...form,
      category,
      liquid: category === 'cash',
      zakat: category !== 'debt',
    })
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
  }

  function edit(account: Account) {
    setForm({
      id: account.id,
      name: account.name,
      category: account.category,
      liquid: account.liquid,
      zakat: account.zakat,
    })
  }

  function archive(account: Account) {
    if (!confirm(`Arkibkan ${account.name}? Baki lama kekal dalam sejarah.`)) return
    dispatch({ type: 'archiveAccount', id: account.id, month: monthOf(new Date()) })
  }

  return (
    <div className="stack">
      <div className="card">
        <h2>{form.id === null ? 'Tambah akaun' : 'Ubah akaun'}</h2>
        <div className="stack">
          <label className="label">
            Nama
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: KWSP"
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
            Dikira sebagai duit boleh cair (untuk kiraan berapa lama duit tahan)
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={form.zakat}
              onChange={(e) => setForm({ ...form, zakat: e.target.checked })}
            />
            Dikira dalam zakat
          </label>
          <div className="inline">
            <button className="btn-primary" onClick={submit} disabled={!form.name.trim()}>
              {form.id === null ? 'Tambah' : 'Simpan'}
            </button>
            {form.id !== null && (
              <button onClick={() => setForm(BLANK)}>Batal</button>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Akaun aktif</h2>
        {active.length === 0 && <p className="muted">Belum ada akaun.</p>}
        {active.map((account) => (
          <div className="row" key={account.id}>
            <div>
              <div>{account.name}</div>
              <div className="muted">
                {CATEGORY_LABEL[account.category]}
                {account.liquid ? ' · Boleh cair' : ''}
                {account.zakat ? ' · Zakat' : ''}
              </div>
            </div>
            <div className="inline">
              <span className="amount">{formatRM(accountValue(data, account, month))}</span>
              <button onClick={() => edit(account)}>Ubah</button>
              <button onClick={() => archive(account)}>Arkib</button>
            </div>
          </div>
        ))}
      </div>

      {archived.length > 0 && (
        <div className="card">
          <h2>Diarkib — tidak dikira lagi</h2>
          {archived.map((account) => (
            <div className="row" key={account.id}>
              <div>
                <div>{account.name}</div>
                <div className="muted">Diarkib pada {account.archivedAt}</div>
              </div>
              <button
                onClick={() =>
                  dispatch({ type: 'updateAccount', account: { ...account, archivedAt: null } })
                }
              >
                Buka semula
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
