import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Checkbox, Flex, Select, Text, TextField } from '@radix-ui/themes'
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
      <Flex justify="between" align="center" mb="2">
        <h1 style={{ margin: 0 }}>Akaun</h1>
        <Flex gap="3" align="center">
          <Link to="/produk" className="muted">
            Produk
          </Link>
          <Button
            onClick={() => {
              setForm(BLANK)
              setOpen(!open)
            }}
          >
            {open ? 'Tutup' : 'Tambah'}
          </Button>
        </Flex>
      </Flex>

      {open && (
        <div className="card">
          <h2>{form.id === null ? 'Akaun baru' : 'Ubah akaun'}</h2>
          <Flex direction="column" gap="3">
            <Text as="label" size="1" color="gray">
              Nama
              <TextField.Root
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: ASB"
                autoFocus
                style={{ marginTop: 6 }}
              />
            </Text>

            <Text as="label" size="1" color="gray">
              Kategori
              <Select.Root value={form.category} onValueChange={(v) => pickCategory(v as Category)}>
                <Select.Trigger style={{ marginTop: 6, width: '100%' }} />
                <Select.Content>
                  {CATEGORIES.map((c) => (
                    <Select.Item key={c} value={c}>
                      {CATEGORY_LABEL[c]}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Text>

            <Text as="label" size="2">
              <Flex gap="2" align="center">
                <Checkbox
                  checked={form.liquid}
                  onCheckedChange={(v) => setForm({ ...form, liquid: v === true })}
                />
                Duit boleh cair
              </Flex>
            </Text>

            <Text as="label" size="2">
              <Flex gap="2" align="center">
                <Checkbox
                  checked={form.zakat}
                  onCheckedChange={(v) => setForm({ ...form, zakat: v === true })}
                />
                Dikira dalam zakat
              </Flex>
            </Text>

            <Button onClick={submit} disabled={!form.name.trim()}>
              {form.id === null ? 'Tambah akaun' : 'Simpan'}
            </Button>

            {form.id !== null && (
              <Flex justify="between">
                <Button variant="ghost" color="red" onClick={archiveEditing}>
                  Arkib akaun ini
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setForm(BLANK)
                    setOpen(false)
                  }}
                >
                  Batal
                </Button>
              </Flex>
            )}
          </Flex>
        </div>
      )}

      {CATEGORIES.map((category) => {
        const accounts = active.filter((a) => a.category === category)
        if (accounts.length === 0) return null
        return (
          <div key={category}>
            <div className="section-title">{CATEGORY_LABEL[category]}</div>
            {accounts.map((account) => (
              <div className="li" key={account.id}>
                <span className={`dot ${account.category}`} />
                <button className="rowbtn" onClick={() => edit(account)}>
                  <span className="name">{account.name}</span>
                  <span className="amt">{formatRM(accountValue(data, account, month))}</span>
                </button>
              </div>
            ))}
          </div>
        )
      })}

      {active.length === 0 && (
        <Text as="p" color="gray" align="center">
          Belum ada akaun. Tekan Tambah.
        </Text>
      )}

      <details className="card">
        <summary className="muted">Cara tahu nombor yang betul</summary>
        <Flex direction="column" gap="2" mt="3">
          <Text as="p" size="2" color="gray" m="0">
            <strong>KWSP</strong> — buka i-Akaun, tab Simpanan. Ambil jumlah simpanan pekerja dan
            majikan, bukan hanya caruman bulan ini.
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>ASNB / ASB</strong> — buka myASNB, ambil Jumlah Pelaburan (bukan keuntungan
            tahun itu).
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>Tunai dan e-dompet</strong> — baki dalam app bank, Versa, ShopeePay Money+, TNG
            GO+ pada hari yang sama setiap bulan.
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>Hutang</strong> — baki pinjaman yang tinggal, bukan jumlah asal. Ambil dari
            penyata bulanan.
          </Text>
        </Flex>
      </details>

      {archived.length > 0 && (
        <>
          <div className="section-title">Diarkib</div>
          {archived.map((account) => (
            <div className="li" key={account.id}>
              <span className="dot" style={{ background: 'var(--gray-8)' }} />
              <Text size="2" color="gray" style={{ flex: 1 }}>
                {account.name} · {account.archivedAt}
              </Text>
              <Button
                variant="ghost"
                size="1"
                onClick={() =>
                  dispatch({ type: 'updateAccount', account: { ...account, archivedAt: null } })
                }
              >
                Buka semula
              </Button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
