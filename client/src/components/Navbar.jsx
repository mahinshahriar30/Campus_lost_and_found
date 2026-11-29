import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import ThemeSwitcher from './ThemeSwitcher.jsx'
import LanguageToggle from './LanguageToggle.jsx'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive
      ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
      : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)
  const handleLogout = () => {
    logout()
    close()
    navigate('/')
  }

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={close}>
        {t('nav.browse')}
      </NavLink>
      <NavLink to="/post" className={linkClass} onClick={close}>
        {t('nav.post')}
      </NavLink>
      <NavLink to="/dashboard" className={linkClass} onClick={close}>
        {t('nav.dashboard')}
      </NavLink>
      {user?.role === 'admin' && (
        <NavLink to="/admin" className={linkClass} onClick={close}>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            {t('nav.admin') === 'nav.admin' ? 'Admin' : t('nav.admin')}
          </span>
        </NavLink>
      )}
    </>
  )

  const authArea = user ? (
    <div className="flex items-center gap-2">
      <NavLink
        to="/profile"
        onClick={close}
        title="Profile Settings"
        className={({ isActive }) =>
          `max-w-[9rem] truncate rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
            isActive
              ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
          }`
        }
      >
        {user.name}
      </NavLink>
      <button type="button" onClick={handleLogout} className="btn btn-secondary !px-3 !py-1.5">
        <LogOut className="h-4 w-4" />
        {t('nav.logout')}
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <Link to="/login" onClick={close} className="btn btn-secondary !px-3 !py-1.5">
        {t('nav.login')}
      </Link>
      <Link to="/register" onClick={close} className="btn btn-primary !px-3 !py-1.5">
        {t('nav.register')}
      </Link>
    </div>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          onClick={close}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            <Search className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline">{t('app.name')}</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">{links}</nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <ThemeSwitcher />
          <LanguageToggle />
          <div className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
          {authArea}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeSwitcher />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={t('nav.menu')}
            aria-expanded={open}
            className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-3 border-t border-zinc-200/80 bg-white px-4 py-4 dark:border-zinc-800/80 dark:bg-zinc-950 lg:hidden">
          <nav className="flex flex-col gap-1">{links}</nav>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <LanguageToggle />
            {authArea}
          </div>
        </div>
      )}
    </header>
  )
}