import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertDialog,
  Button,
  Checkbox,
  Flex,
  Heading,
  Link as RadixLink,
  Select,
  Text,
  TextField,
} from '@radix-ui/themes'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatMonth, monthOf } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import type { Account, BucketId, Category } from '../data/types'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import { BUCKETS } from '../lib/buckets'
import { defaultPerformance } from '../lib/performance'
import { Card, Divider, PageTitle, Button as HartaButton } from '../components/ui'
import { Plus } from 'lucide-react'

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
      <Flex justify="end" mb="3">
        <Flex gap="3" align="center">
          <RadixLink asChild size="2">
            <Link to="/produk">Produk</Link>
          </RadixLink>
          <Button
            className="account-form-action"
            onClick={() => {
              setForm(BLANK)
              setOpen(!open)
            }}
          >
            <Flex gap="2" align="center">
              <Plus size={16} />
              {open ? 'Tutup' : 'Tambah'}
            </Flex>
          </Button>
        </Flex>
      </Flex>

      {open && (
        <Card className="mb-4">
          <div className="mb-4">
            <Heading as="h2" size="3">
              {form.id === null ? 'Akaun baharu' : 'Ubah akaun'}
            </Heading>
            {form.id !== null && (
              <Text as="p" size="1" color="gray" mt="1">
                Kemas kini maklumat {form.name}.
              </Text>
            )}
          </div>

          <div className="account-form-section border-t border-[var(--line)] pt-3">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
              <span className="h-0.5 w-4 bg-[var(--accent)]" aria-hidden="true" />
              Butiran asas
            </div>
            <div className="account-form-primary">
              <Text as="label" size="1" color="gray">
                Nama
                <TextField.Root
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: ASB"
                  autoFocus
                  className="mt-2"
                />
              </Text>
            </div>
            <div className="account-form-pair grid grid-cols-1 gap-3 sm:grid-cols-2 mt-3">
              <Text as="label" size="1" color="gray">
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
              </Text>

              <Text as="label" size="1" color="gray">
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
              </Text>
            </div>
          </div>

          <div className="account-form-section mt-4 border-t border-[var(--line)] pt-3">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
              <span className="h-0.5 w-4 bg-[var(--accent)]" aria-hidden="true" />
              Perlakuan
            </div>
            <div className="account-form-options flex flex-wrap gap-2">
              <Text
                as="label"
                size="2"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3"
              >
                <Checkbox
                  checked={form.liquid}
                  onCheckedChange={(v) => setForm({ ...form, liquid: v === true })}
                />
                Duit boleh cair
              </Text>

              <Text
                as="label"
                size="2"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3"
              >
                <Checkbox
                  checked={form.zakat}
                  onCheckedChange={(v) => setForm({ ...form, zakat: v === true })}
                />
                Dikira dalam zakat
              </Text>

              <Text
                as="label"
                size="2"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel-raised)] px-3"
              >
                <Checkbox
                  checked={form.performance}
                  onCheckedChange={(v) => setForm({ ...form, performance: v === true })}
                />
                Kira untung pelaburan
              </Text>
            </div>
            <Text as="p" size="1" color="gray" mt="2">
              Termasuk dalam kad Prestasi pelaburan di Rancang.
            </Text>

            {form.id === null && latestMonth(data) !== null && (
              <Text as="label" size="1" color="gray" className="mt-3 block">
                Baki pada {formatMonth(latestMonth(data) ?? month)} (kosongkan kalau akaun ini betul-betul baharu)
                <TextField.Root
                  type="number"
                  min="0"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder="0.00"
                  className="mt-2"
                />
              </Text>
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
                    <HartaButton tone="danger" className="account-form-action">Arkib akaun ini</HartaButton>
                  </AlertDialog.Trigger>
                  <AlertDialog.Content maxWidth="420px">
                    <AlertDialog.Title>Arkib {form.name}?</AlertDialog.Title>
                    <AlertDialog.Description size="2">
                      Baki lama kekal dalam sejarah. Akaun ini tak lagi dikira dari bulan ini.
                    </AlertDialog.Description>
                    <Flex gap="3" mt="4" justify="end">
                      <AlertDialog.Cancel asChild>
                        <HartaButton tone="secondary" className="account-form-action">Batal</HartaButton>
                      </AlertDialog.Cancel>
                      <AlertDialog.Action asChild>
                        <HartaButton tone="danger" onClick={archiveEditing} className="account-form-action">Arkib</HartaButton>
                      </AlertDialog.Action>
                    </Flex>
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

      <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
        {CATEGORIES.map((category) => {
          const accounts = active.filter((a) => a.category === category)
          if (accounts.length === 0) return null
          return (
            <div key={category} className="mb-4 break-inside-avoid">
              <div className="mb-2 px-4 text-sm font-medium text-[var(--muted)]">
                {CATEGORY_LABEL[category]}
              </div>
              <Card>
                {accounts.map((account, index) => (
                  <div key={account.id}>
                    {index > 0 && <Divider />}
                    <div className="-mx-2 rounded-lg px-2">
                      <Button
                        variant="ghost"
                        color="gray"
                        onClick={() => edit(account)}
                        className="account-row-button w-full justify-between px-2 py-3"
                      >
                        <Text size="3" className="min-w-0 truncate">{account.name}</Text>
                        <Text size="3" className="amt whitespace-nowrap">
                          {formatRM(accountValue(data, account, month))}
                        </Text>
                      </Button>
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          )
        })}
      </div>

      {active.length === 0 && (
        <Text as="p" color="gray" align="center">
          Belum ada akaun. Tekan Tambah.
        </Text>
      )}

      <Divider />

      <details>
        <summary>
          <Text size="2" color="gray">
            Buka: cara tahu nombor yang betul
          </Text>
        </summary>
        <Flex direction="column" gap="2" mt="2">
          <Text as="p" size="2" color="gray" m="0">
            <strong>KWSP:</strong> buka i-Akaun, tab Simpanan. Ambil jumlah simpanan pekerja dan
            majikan, bukan hanya caruman bulan ini.
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>ASNB / ASB:</strong> buka myASNB, ambil Jumlah Pelaburan (bukan keuntungan tahun
            itu).
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>Tunai dan e-dompet:</strong> baki dalam app bank, Versa, ShopeePay Money+, TNG GO+
            pada hari yang sama setiap bulan.
          </Text>
          <Text as="p" size="2" color="gray" m="0">
            <strong>Hutang:</strong> baki pinjaman yang tinggal, bukan jumlah asal. Ambil dari
            penyata bulanan.
          </Text>
        </Flex>
      </details>

      {archived.length > 0 && (
        <>
          <div className="mb-2 mt-4">
            <span className="text-sm font-medium text-[var(--muted)]">Diarkib</span>
          </div>
          {archived.map((account) => (
            <Flex key={account.id} justify="between" align="center" py="3">
              <Text size="2" color="gray">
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
            </Flex>
          ))}
        </>
      )}
    </>
  )
}


