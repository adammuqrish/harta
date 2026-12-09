import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Update from './pages/Update'
import Accounts from './pages/Accounts'
import Settings from './pages/Settings'
import Plan from './pages/Plan'
import Money from './pages/Money'
import Products from './pages/Products'
import Budget from './pages/Budget'
import Bucket from './pages/Bucket'
import FinShell from './components/FinShell'

import { useHarta } from './data/store'
import { Button } from './components/ui'

export default function App() {
  const { status, reload } = useHarta()

  useEffect(() => {
    void useHarta.getState().reload()
  }, [])

  if (status === 'loading') {
    return (
      <div className="page">
        <h1 className="text-sm text-[var(--muted)]">Memuatkan data...</h1>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="page">
        <div className="rounded border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          <h1 className="font-bold">Tak dapat sambung ke penyimpanan data.</h1>
          <p>Semak sambungan, kemudian cuba lagi.</p>
          <div className="mt-2">
            <Button onClick={reload}>Cuba lagi</Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<FinShell />}>
        <Route index element={<Dashboard />} />
        <Route path="update" element={<Update />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="rancang" element={<Plan />} />
        <Route path="duit" element={<Money />} />
        <Route path="bajet" element={<Budget />} />
        <Route path="bucket" element={<Bucket />} />
        <Route path="produk" element={<Products />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
