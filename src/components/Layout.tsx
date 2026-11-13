import { NavLink, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="wrap">
      <nav>
        <span className="brand">Harta</span>
        <NavLink to="/" end>
          Papan Pemuka
        </NavLink>
        <NavLink to="/update">Isi Cepat</NavLink>
        <NavLink to="/accounts">Akaun</NavLink>
        <NavLink to="/settings">Tetapan</NavLink>
      </nav>
      <Outlet />
    </div>
  )
}
