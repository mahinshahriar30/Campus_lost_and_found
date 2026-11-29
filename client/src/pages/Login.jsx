import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { user, login } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    const found = {}
    if (!form.email.trim()) found.email = t('val.required')
    else if (!EMAIL_RE.test(form.email.trim())) found.email = t('val.email')
    if (!form.password) found.password = t('val.required')
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      await login(form.email.trim(), form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(getErrorMessage(err, t))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t('auth.loginSubtitle')}</p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="label">
              {t('auth.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
              className="input"
            />
            {errors.email && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.email}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="label !mb-0">
                {t('auth.password')}
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={update('password')}
              className="input mt-1.5"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.password}</p>
            )}
          </div>

          {serverError && <div className="alert-error">{serverError}</div>}

          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            {busy ? t('auth.loggingIn') : t('auth.loginButton')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-600 dark:text-zinc-400">
          {t('auth.noAccount')}{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700 dark:text-zinc-100 dark:hover:text-zinc-300"
          >
            {t('nav.register')}
          </Link>
        </p>
      </div>
    </div>
  )
}