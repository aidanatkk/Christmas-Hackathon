import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { signOut } from '../services/authService'
import { isMock } from '../lib/supabase'
import { Logo } from './Art'
import { Avatar } from './ui'

const links = [
  ['/dashboard', 'Dashboard', '🏠'],
  ['/groups', 'My Groups', '👥'],
  ['/groups/new', 'Create Group', '➕'],
  ['/join', 'Join Group', '🎟️'],
  ['/settings', 'Settings', '⚙️']
]

export default function Layout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  async function logout() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="shell">
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <Logo light />
        <nav onClick={() => setOpen(false)}>
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end className="nav-link">
              <span className="nav-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="me">
            <Avatar name={user.name} url={user.avatar_url} size={36} />
            <div>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
          </div>
          <button className="nav-link logout" onClick={logout}>
            <span className="nav-icon">🚪</span>
            Log Out
          </button>
          {isMock && <span className="mock-tag">Demo mode</span>}
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
          <Logo />
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      {open && <div className="overlay" onClick={() => setOpen(false)} />}
    </div>
  )
}
