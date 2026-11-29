import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Register() {
  const { user, register } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({
    name: '',
    email: '',
    student_id: '',
    contact_info: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    const found = {}
    if (!form.name.trim()) found.name = t('val.required')
    if (!form.email.trim()) found.email = t('val.required')
    else if (!EMAIL_RE.test(form.email.trim())) found.email = t('val.email')
    if (!form.student_id.trim()) found.student_id = t('val.required')
    if (!form.contact_info.trim()) found.contact_info = t('val.required')
    if (!form.password) found.password = t('val.required')
    else if (form.password.length < 8) found.password = t('val.passwordShort')
    if (form.confirm !== form.password) found.confirm = t('val.passwordMismatch')
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        student_id: form.student_id.trim(),
        contact_info: form.contact_info.trim(),
        password: form.password,
      })
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(getErrorMessage(err, t))
      setBusy(false)
    }
  }

  const field = (key, labelKey, props = {}) => (
    <div>
      <label htmlFor={key} className="label">
        {t(labelKey)}
      </label>
      <input id={key} value={form[key]} onChange={update(key)} className="input" {...props} />
      {errors[key] && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors[key]}</p>}
    </div>
  )

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {t('auth.registerTitle')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t('auth.registerSubtitle')}</p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {field('name', 'auth.name', { autoComplete: 'name' })}
          {field('email', 'auth.email', { type: 'email', autoComplete: 'email' })}
          {field('student_id', 'auth.studentId')}
          <div>
            {field('contact_info', 'auth.contact', { placeholder: t('auth.contactPlaceholder') })}
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t('auth.contactHint')}</p>
          </div>
          {field('password', 'auth.password', { type: 'password', autoComplete: 'new-password' })}
          {field('confirm', 'auth.confirm', { type: 'password', autoComplete: 'new-password' })}

          {serverError && <div className="alert-error">{serverError}</div>}

          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {busy ? t('auth.registering') : t('auth.registerButton')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-600 dark:text-zinc-400">
          {t('auth.haveAccount')}{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700 dark:text-zinc-100 dark:hover:text-zinc-300"
          >
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  )
}