import LanguageSelect from '../components/LanguageSelect'
import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { signOut } from '../services/authService'
import { isMock } from '../lib/supabase'
import { Logo } from './Art'
import { GiftIcon, HomeIcon, LogoutIcon, MenuIcon, PlusCircleIcon, SettingsIcon, UserPlusIcon, UsersIcon } from './Icons'

export default function Layout() {
  useLanguage()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  const inGroup = pathname.startsWith('/groups') && pathname !== '/groups/new'
  const links = [
    ['/dashboard', t("Dashboard"), HomeIcon, pathname === '/dashboard'],
    ['/groups', t("My Groups"), UsersIcon, inGroup],
    ['/groups/new', t("Create Group"), PlusCircleIcon, pathname === '/groups/new'],
    ['/wishlists', t('Wishlists'), GiftIcon, pathname === '/wishlists'],
    ['/join', t("Join Group"), UserPlusIcon, pathname === '/join']
  ]

  async function logout() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="shell">
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <Link to="/dashboard" style={{ textDecoration: 'none' }}><Logo light /></Link>
        <LanguageSelect />
        <nav onClick={() => setOpen(false)}>
          {links.map(([to, label, Icon, active]) => (
            <Link key={to} to={to} className={'nav-link' + (active ? ' active' : '')}>
              <Icon size={21} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom" onClick={() => setOpen(false)}>
          <NavLink to="/settings" className="nav-link">
            <SettingsIcon size={21} /> {t("Settings")} </NavLink>
          <button className="nav-link" onClick={logout}>
            <LogoutIcon size={21} /> {t("Log Out")} </button>
          {isMock && <span className="mock-tag">{t("Demo mode")}</span>}
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setOpen(!open)} aria-label={t("Menu")}><MenuIcon size={24} /></button>
          <Logo light />
          <LanguageSelect />
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      {open && <div className="overlay" onClick={() => setOpen(false)} />}
    </div>
  )
}
