import { useEffect, useState } from 'react'
import { CheckCircle2, Save, User } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'

export default function Profile() {
  const { user, setUser, refreshUser } = useAuth()
  const { t } = useLanguage()

  const [form, setForm] = useState({
    name: '',
    contact_info: '',
  })
  const [errors, setErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        contact_info: user.contact_info || '',
      })
    }
  }, [user])

  const update = (key) => (e) => {
    setStatusMessage('')
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setStatusMessage('')

    const found = {}
    if (!form.name.trim()) found.name = t('val.required')
    if (!form.contact_info.trim()) found.contact_info = t('val.required')
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const { data } = await api.patch('/auth/profile', {
        name: form.name.trim(),
        contact_info: form.contact_info.trim(),
      })

      if (data.user && typeof setUser === 'function') {
        setUser(data.user)
      } else if (typeof refreshUser === 'function') {
        await refreshUser()
      }

      setStatusMessage(data.message || 'Profile updated successfully.')
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl py-4">
      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Profile Settings
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Update your display name and contact details. Student ID is permanent.
            </p>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="profile-email" className="label">
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={user?.email || ''}
              disabled
              className="input cursor-not-allowed opacity-70"
            />
          </div>

          <div>
            <label htmlFor="profile-student-id" className="label">
              Student ID
            </label>
            <input
              id="profile-student-id"
              type="text"
              value={user?.student_id || ''}
              disabled
              className="input cursor-not-allowed opacity-70"
            />
          </div>

          <div>
            <label htmlFor="profile-name" className="label">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={form.name}
              onChange={update('name')}
              className="input"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-contact" className="label">
              Contact Info
            </label>
            <input
              id="profile-contact"
              type="text"
              value={form.contact_info}
              onChange={update('contact_info')}
              className="input"
            />
            {errors.contact_info && (
              <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.contact_info}</p>
            )}
          </div>

          {statusMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {error && <div className="alert-error">{error}</div>}

          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}