import { useEffect, useState } from 'react'
import QuickRecord from './QuickRecord'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  ChevronLeft,
  Eye,
  Goal,
  LayoutDashboard,
  Plus,
  Receipt,
  TrendingUp,
  Wrench,
} from 'lucide-react'
import { useHarta } from '../data/store'
import { formatMonth, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { formatRM } from '../lib/money'
import { fetchGold, isStale } from '../lib/gold'

const MENU = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, sub: [] as { label: string; to: string }[] },
  {
    label: 'Expenses & Budget',
    to: '/duit',
    icon: Receipt,
    sub: [{ label: 'Bajet & bil', to: '/bajet' }],
  },
  {
    label: 'Investments',
    to: '/bucket',
    icon: TrendingUp,
    sub: [
      { label: 'Kemas kini baki', to: '/update' },
      { label: 'Urus akaun', to: '/accounts' },
      { label: 'Produk', to: '/produk' },
    ],
  },
  { label: 'Financial Goals', to: '/rancang', icon: Goal, sub: [] },
  { label: 'Utilities', to: '/lagi', icon: Wrench, sub: [{ label: 'Tetapan', to: '/settings' }] },
]

export default function FinShell() {
  const { data, dispatch, saveError, conflict, reload } = useHarta()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [privateMode, setPrivateMode] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)

  useEffect(() => {
    if (!isStale(data.settings.goldFetchedAt, new Date())) return
    fetchGold()
      .then(({ goldPerGram, fetchedAt }) =>
        dispatch({ type: 'updateSettings', patch: { goldPerGram, goldFetchedAt: fetchedAt } }),
      )
      .catch(() => {})
  }, [])

  const gold = data.settings.goldPerGram
  const month = pathname === '/' ? formatMonth(lastUpdated(data) ?? monthOf(new Date())) : ''

  return (
    <div className={`flex min-h-screen bg-[#F8FAFC] text-slate-900 ${privateMode ? 'money-blur' : ''}`}>
      <aside className={`${collapsed ? 'w-16' : 'w-56'} shrink-0 border-r border-slate-200 bg-white p-3`}>
        <div className="mb-6 flex items-center justify-between">
          {!collapsed && <span className="text-lg font-bold">Harta</span>}
          <button
            type="button"
            aria-label={collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            onClick={() => setCollapsed((v) => !v)}
            className="rounded p-1 hover:bg-slate-100"
          >
            <ChevronLeft size={18} className={collapsed ? 'rotate-180' : ''} />
          </button>
        </div>
        <nav className="flex flex-col gap-1">
          {MENU.map((item) => {
            const Icon = item.icon
            const active = pathname === item.to
            return (
              <div key={item.label}>
                <Link
                  to={item.to}
                  className={`flex items-center gap-2 rounded px-2 py-2 text-sm ${
                    active ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-50'
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
                {!collapsed && item.sub.length > 0 && (
                  <div className="ml-8 flex flex-col">
                    {item.sub.map((s) => (
                      <Link key={s.to} to={s.to} className="py-1 text-xs text-slate-500 hover:text-emerald-700">
                        {s.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-5 py-3">
          <span className="font-semibold">{pathname === '/' ? 'Dashboard' : 'Harta'}</span>
          {month && <span className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600">{month}</span>}
          <div className="ml-auto flex items-center gap-2">
            <span data-money className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700">
              Gold 999: {gold === null ? 'Belum ada' : formatRM(gold)}/g
            </span>
            <button
              type="button"
              aria-label={privateMode ? 'Tunjuk angka' : 'Sembunyikan angka'}
              title={privateMode ? 'Tunjuk angka' : 'Sembunyikan angka'}
              onClick={() => setPrivateMode((v) => !v)}
              className="rounded border border-slate-200 p-2 hover:bg-slate-50"
            >
              <Eye size={16} />
            </button>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
            className="flex items-center gap-1 rounded bg-emerald-500 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              <Plus size={16} /> Quick Record
            </button>
          </div>
        </header>

        <main className="p-5">
          {saveError && (
            <div className="mb-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              Data terakhir tak dapat disimpan. Sambungan ke penyimpanan terganggu.
            </div>
          )}
          {conflict && (
            <div className="mb-3 rounded border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
              Data ini telah diubah di tempat lain. Perubahan terakhir awak tak disimpan.
              <button type="button" onClick={() => void reload()} className="ml-2 underline">
                Muat semula
              </button>
            </div>
          )}
          <Outlet />
        </main>
        {pathname !== '/' && (
          <nav className="fixed bottom-0 left-0 right-0 z-20 flex border-t border-slate-200 bg-white">
            {[
              { to: '/', label: 'Wang Saya' },
              { to: '/update', label: 'Kemas kini' },
              { to: '/duit', label: 'Belanja' },
              { to: '/lagi', label: 'Lagi' },
            ].map((t) => (
              <Link key={t.to} to={t.to} className="flex-1 py-3 text-center text-xs text-slate-600 hover:text-emerald-700">
                {t.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <QuickRecord open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  )
}
