import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import type { Account, BucketId, Category } from '../data/types'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import { BUCKETS } from '../lib/buckets'
import { defaultPerformance } from '../lib/performance'
import { Badge, Card, Divider, PageTitle, Button as HartaButton } from '../components/ui'
import { Input, Select, Checkbox } from '../components/form-controls'
import { AlertDialog } from '../components/dialog'

interface Form {
  id: string | null
  name: string
  category: Category
  liquid: boolean
  zakat: boolean
  performance: boolean
  bucket: BucketId | ''
}

const BLANK: Form = {
  id: null,
  name: '',
  category: 'cash',
  liquid: true,
  zakat: true,
  performance: false,
  bucket: '',
}

const CATEGORY_DISPLAY_ORDER: Category[] = [
  'retirement',
  'fund',
  'debt',
  'cash',
  ...CATEGORIES.filter((c) => !['retirement', 'fund', 'debt', 'cash'].includes(c)),
]

export default function Accounts() {
  const { data, dispatch } = useHarta()
  const [form, setForm] = useState<Form>(BLANK)
  const [open, setOpen] = useState(false)
  const [openingBalance, setOpeningBalance] = useState('')
  const month = latestMonth(data) ?? monthOf(new Date())

  const active = data.accounts.filter((a) => a.archivedAt === null)
  const archived = data.accounts.filter((a) => a.archivedAt !== null)

  function pickCategory(category: Category) {
    setForm({
      ...form,
      category,
      liquid: category === 'cash',
      zakat: category !== 'debt',
      performance: defaultPerformance(category),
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
        performance: form.performance,
        ...(form.bucket === '' ? {} : { bucket: form.bucket }),
        archivedAt: null,
      }
      dispatch({ type: 'addAccount', account })
      const anchor = latestMonth(data)
      const opening = parseAmount(openingBalance)
      if (anchor !== null && opening !== null) {
        dispatch({ type: 'setBalance', accountId: account.id, month: anchor, amount: opening })
      }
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
          performance: form.performance,
          ...(form.bucket === '' ? {} : { bucket: form.bucket }),
        },
        clearBucket: form.bucket === '',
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
      performance: account.performance ?? defaultPerformance(account.category),
      bucket: account.bucket ?? '',
    })
    setOpen(true)
  }

  function archive(account: Account) {
    dispatch({ type: 'archiveAccount', id: account.id, month: monthOf(new Date()) })
  }

  function archiveEditing() {
    const account = data.accounts.find((a) => a.id === form.id)
    if (!account) return
    archive(account)
    setForm(BLANK)
    setOpeningBalance('')
    setOpen(false)
  }

  return (
    <>
      <PageTitle title="Akaun" />
      <div className="mb-3 flex justify-end">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/produk" className="inline-flex min-h-11 items-center text-sm text-[var(--accent)]">Produk</Link>
          <HartaButton
            className="account-form-action"
            onClick={() => {
              setForm(BLANK)
              setOpen(!open)
            }}
          >
            <span className="flex items-center gap-2">
              <Plus size={16} />
              {open ? 'Tutup' : 'Tambah'}
            </span>
          </HartaButton>
        </div>
      </div>

      {open && (
        <Card className="mb-4">
          <div className="mb-4">
            <h2 className="text-base font-semibold">{form.id === null ? 'Akaun baharu' : 'Ubah akaun'}</h2>
            {form.id !== null && (
              <p className="mt-1 text-xs text-[var(--muted)]">Kemas kini maklumat {form.name}.</p>
            )}
          </div>

          <div className="account-form-section border-t border-[var(--line)] pt-3">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
              <span className="h-0.5 w-4 bg-[var(--accent)]" aria-hidden="true" />
              Butiran asas
            </div>
            <div className="account-form-primary">
              <label className="text-xs text-[var(--muted)]">
                Nama
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: ASB"
                  autoFocus
                  className="mt-2"
                />
              </label>
            </div>
            <div className="account-form-pair grid grid-cols-1 gap-3 sm:grid-cols-2 mt-3">
              <label className="text-xs text-[var(--muted)]">
                Kategori
                <Select.Root value={form.category} onValueChange={(v) => pickCategory(v as Category)}>
                  <Select.Trigger className="mt-2 w-full" />
                  <Select.Content>
                    {CATEGORIES.map((c) => (
                      <Select.Item key={c} value={c}>
                        {CATEGORY_LABEL[c]}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </label>

              <label className="text-xs text-[var(--muted)]">
                Bucket
                <Select.Root
                  value={form.bucket === '' ? 'none' : form.bucket}
                  onValueChange={(v) => setForm({ ...form, bucket: v === 'none' ? '' : (v as BucketId) })}
                >
                  <Select.Trigger className="mt-2 w-full" />
                  <Select.Content>
                    <Select.Item value="none">Tiada bucket</Select.Item>
                    {BUCKETS.map((bucket) => (
                      <Select.Item key={bucket.id} value={bucket.id}>
                        {bucket.label}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </label>
            </div>
          </div>

          <div className="account-form-section mt-4 border-t border-[var(--line)] pt-3">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
              <span className="h-0.5 w-4 bg-[var(--accent)]" aria-hidden="true" />
              Perlakuan
            </div>
            <div className="account-form-options flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3 text-sm">
                <Checkbox
                  checked={form.liquid}
                  onCheckedChange={(v) => setForm({ ...form, liquid: v === true })}
                />
                Duit boleh cair
              </label>

              <label className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3 text-sm">
                <Checkbox
                  checked={form.zakat}
                  onCheckedChange={(v) => setForm({ ...form, zakat: v === true })}
                />
                Dikira dalam zakat
              </label>

              <label className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3 text-sm">
                <Checkbox
                  checked={form.performance}
                  onCheckedChange={(v) => setForm({ ...form, performance: v === true })}
                />
                Kira untung pelaburan
              </label>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">Termasuk dalam kad Prestasi pelaburan di Rancang.</p>

            {form.id === null && latestMonth(data) !== null && (
              <label className="mt-3 block text-xs text-[var(--muted)]">
                Baki pada {formatMonth(latestMonth(data) ?? month)} (kosongkan kalau akaun ini betul-betul baharu)
                <Input
                  type="number"
                  min="0"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder="0.00"
                  className="mt-2"
                />
              </label>
            )}
          </div>

          <div className="account-form-footer mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-[var(--line)] pt-3">
            <HartaButton tone="primary" onClick={submit} disabled={!form.name.trim()} className="w-full sm:w-auto">
              {form.id === null ? 'Tambah akaun' : 'Simpan'}
            </HartaButton>
            {form.id !== null && (
              <>
                <AlertDialog.Root>
                  <AlertDialog.Trigger asChild>
                    <button type="button" className="ui-button ui-button-danger account-form-action">Arkib akaun ini</button>
                  </AlertDialog.Trigger>
                  <AlertDialog.Content className="max-w-[420px]">
                    <AlertDialog.Title>Arkib {form.name}?</AlertDialog.Title>
                    <AlertDialog.Description className="text-sm text-[var(--muted)]">
                      Baki lama kekal dalam sejarah. Akaun ini tak lagi dikira dari bulan ini.
                    </AlertDialog.Description>
                    <div className="mt-4 flex justify-end gap-3">
                      <AlertDialog.Cancel asChild>
                        <button type="button" className="ui-button ui-button-secondary account-form-action">Batal</button>
                      </AlertDialog.Cancel>
                      <AlertDialog.Action asChild>
                        <button type="button" className="ui-button ui-button-danger account-form-action" onClick={archiveEditing}>Arkib</button>
                      </AlertDialog.Action>
                    </div>
                  </AlertDialog.Content>
                </AlertDialog.Root>
                <HartaButton
                  tone="secondary"
                  className="account-form-action"
                  onClick={() => {
                    setForm(BLANK)
                    setOpen(false)
                  }}
                >
                  Batal
                </HartaButton>
              </>
            )}
          </div>
        </Card>
      )}

      <div className="columns-1 gap-4 md:columns-2">
        {CATEGORY_DISPLAY_ORDER.map((category) => {
          const accounts = active.filter((a) => a.category === category)
          if (accounts.length === 0) return null
          return (
            <div key={category} className="mb-4 break-inside-avoid">
              <div className="mb-2 px-4 text-sm font-medium text-[var(--muted)]">
                <Badge tone="neutral" className="border border-[var(--line)]">{CATEGORY_LABEL[category]}</Badge>
              </div>
              <Card>
                {accounts.map((account, index) => (
                  <div key={account.id}>
                    {index > 0 && <Divider />}
                    <div className="-mx-2 rounded-lg px-2">
                      <button
                        type="button"
                        onClick={() => edit(account)}
                        className="account-row-button w-full justify-between px-2 py-3"
                      >
                        <span className="min-w-0 truncate text-base">{account.name}</span>
                        <span className="min-w-0 break-words tabular-nums text-base">{formatRM(accountValue(data, account, month))}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          )
        })}
      </div>

      {active.length === 0 && (
        <p className="text-center text-[var(--muted)]">Belum ada akaun. Tekan Tambah.</p>
      )}

      <Divider />

      <details>
        <summary className="flex min-h-11 items-center">
          <span className="text-sm text-[var(--muted)]">Buka: cara tahu nombor yang betul</span>
        </summary>
        <div className="mt-2 flex flex-col gap-2">
          <p className="m-0 text-sm text-[var(--muted)]">
            <strong>KWSP:</strong> buka i-Akaun, tab Simpanan. Ambil jumlah simpanan pekerja dan
            majikan, bukan hanya caruman bulan ini.
          </p>
          <p className="m-0 text-sm text-[var(--muted)]">
            <strong>ASNB / ASB:</strong> buka myASNB, ambil Jumlah Pelaburan (bukan keuntungan tahun
            itu).
          </p>
          <p className="m-0 text-sm text-[var(--muted)]">
            <strong>Tunai dan e-dompet:</strong> baki dalam app bank, Versa, ShopeePay Money+, TNG GO+
            pada hari yang sama setiap bulan.
          </p>
          <p className="m-0 text-sm text-[var(--muted)]">
            <strong>Hutang:</strong> baki pinjaman yang tinggal, bukan jumlah asal. Ambil dari
            penyata bulanan.
          </p>
        </div>
      </details>

      {archived.length > 0 && (
        <>
          <div className="mb-2 mt-4">
            <Badge tone="neutral" className="border border-[var(--line)]">Diarkib</Badge>
          </div>
          {archived.map((account) => (
            <div key={account.id} className="flex items-center justify-between py-3">
              <span className="text-sm text-[var(--muted)]">
                {account.name} · {account.archivedAt}
              </span>
              <button
                type="button"
                className="ui-button ui-button-secondary"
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
