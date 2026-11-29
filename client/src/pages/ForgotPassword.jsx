import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react'
import api from '../api/axios'
import { useLanguage } from '../context/LanguageContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'

export default function ForgotPassword() {
  const { t } = useLanguage()
  const navigate = useNavigate()

  const [step, setStep] = useState('request') // 'request' | 'reset' | 'done'
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [infoMessage, setInfoMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleRequestCode = async (e) => {
    e.preventDefault()
    setError('')
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
      setError('Please enter your registered email address.')
      return
    }

    setBusy(true)
    try {
      const { data } = await api.post('/auth/forgot-password', { email: cleanEmail })
      setEmail(cleanEmail)
      setInfoMessage(data.message || 'A 6-digit reset code has been sent to your email.')
      setStep('reset')
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setError('')

    if (!code.trim() || !newPassword) {
      setError('Please enter the 6-digit code and a new password.')
      return
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        code: code.trim(),
        newPassword,
      })
      setInfoMessage(data.message || 'Password updated successfully.')
      setStep('done')
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <Link
        to="/login"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Login
      </Link>

      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        Reset Password
      </h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        {step === 'request' && 'Enter your registered account email to receive a 6-digit reset code.'}
        {step === 'reset' && `Enter the 6-digit code sent to ${email} and choose a new password.`}
        {step === 'done' && 'Your password has been updated.'}
      </p>

      <div className="card mt-5 p-5 sm:p-6">
        {step === 'request' && (
          <form onSubmit={handleRequestCode} noValidate className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="label">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="input"
              />
            </div>

            {error && <div className="alert-error">{error}</div>}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? <Spinner className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
              {busy ? 'Sending code...' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} noValidate className="space-y-4">
            {infoMessage && (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                {infoMessage}
              </div>
            )}

            <div>
              <label htmlFor="reset-code" className="label">
                6-Digit Reset Code
              </label>
              <input
                id="reset-code"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="input tracking-widest"
              />
            </div>

            <div>
              <label htmlFor="new-password" className="label">
                New Password (min 8 characters)
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label htmlFor="confirm-password" className="label">
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input"
              />
            </div>

            {error && <div className="alert-error">{error}</div>}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
              {busy ? 'Updating password...' : 'Reset Password'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError('')
                setCode('')
                setStep('request')
              }}
              className="btn btn-secondary w-full"
            >
              Use a different email / Resend code
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{infoMessage}</p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="btn btn-primary w-full"
            >
              Continue to Login
            </button>
          </div>
        )}
      </div>
    </div>
  )
}