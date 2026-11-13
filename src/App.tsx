import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Update from './pages/Update'
import Accounts from './pages/Accounts'
import Settings from './pages/Settings'
import Plan from './pages/Plan'
import Money from './pages/Money'
import Products from './pages/Products'
import { useHarta } from './data/store'

export default function App() {
  const { status, reload } = useHarta()

  useEffect(() => {
    void useHarta.getState().reload()
  }, [])

  if (status === 'loading') {
    return (
      <div className="wrap">
        <p className="muted">Memuatkan data...</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="wrap">
        <div className="banner">
          <strong>Tak dapat sambung ke database.</strong>
          <p>Pastikan MySQL dan API hidup, kemudian cuba lagi.</p>
          <button className="btn-primary" onClick={reload}>
            Cuba lagi
          </button>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="update" element={<Update />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="rancang" element={<Plan />} />
        <Route path="duit" element={<Money />} />
        <Route path="produk" element={<Products />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
