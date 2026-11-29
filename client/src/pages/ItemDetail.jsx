import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Hash,
  LogIn,
  MapPin,
  Phone,
  Send,
  Tag,
  Trash2,
  User,
} from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { TypeBadge, StatusBadge } from '../components/Badges.jsx'
import ItemImage from '../components/ItemImage.jsx'
import Spinner, { PageSpinner } from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'
import { formatDate } from '../utils/format.js'

function Info({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {label}
        </p>
        <p className="break-words font-medium text-zinc-900 dark:text-zinc-100">{children}</p>
      </div>
    </div>
  )
}

export default function ItemDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { t, lang } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const [message, setMessage] = useState('')
  const [claimBusy, setClaimBusy] = useState(false)
  const [claimError, setClaimError] = useState('')
  const [claimSent, setClaimSent] = useState(false)

  const [ownerBusy, setOwnerBusy] = useState(false)
  const [ownerError, setOwnerError] = useState(null)

  // Re-fetch when the viewer logs in/out so contact info & ownership stay correct.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    api
      .get(`/items/${id}`)
      .then(({ data }) => !cancelled && setItem(data.item))
      .catch((err) => !cancelled && setLoadError(err))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id, user?.id])

  const submitClaim = async (e) => {
    e.preventDefault()
    setClaimError('')
    if (message.trim().length < 10) {
      setClaimError(t('val.claimShort'))
      return
    }
    setClaimBusy(true)
    try {
      await api.post(`/claims/${id}`, { message: message.trim() })
      setClaimSent(true)
      setMessage('')
    } catch (err) {
      setClaimError(getErrorMessage(err, t))
    } finally {
      setClaimBusy(false)
    }
  }

  const resolveItem = async () => {
    setOwnerBusy(true)
    setOwnerError(null)
    try {
      const { data } = await api.patch(`/items/${id}/resolve`)
      setItem((prev) => ({ ...prev, status: data.item.status }))
    } catch (err) {
      setOwnerError(err)
    } finally {
      setOwnerBusy(false)
    }
  }

  const deleteItem = async () => {
    if (!window.confirm(t('item.confirmDelete'))) return
    setOwnerBusy(true)
    setOwnerError(null)
    try {
      await api.delete(`/items/${id}`)
      navigate('/')
    } catch (err) {
      setOwnerError(err)
      setOwnerBusy(false)
    }
  }

  if (loading) return <PageSpinner label={t('common.loading')} />

  if (loadError || !item) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-12 text-center">
        <div className="alert-error">{getErrorMessage(loadError, t)}</div>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          {t('item.back')}
        </Link>
      </div>
    )
  }

  const resolved = item.status === 'Resolved'

  return (
    <div className="space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900 hover:underline dark:text-zinc-300 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('item.back')}
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: image + details */}
        <div className="card overflow-hidden lg:col-span-3">
          <ItemImage
            src={item.image_url}
            alt={item.title}
            className="aspect-[4/3] max-h-[28rem] w-full border-b border-zinc-200/80 dark:border-zinc-800"
          />
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <TypeBadge type={item.type} />
              <StatusBadge status={item.status} />
            </div>
            <h1 className="text-2xl font-bold leading-snug tracking-tight text-zinc-900 dark:text-zinc-100">
              {item.title}
            </h1>

            <div>
              <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t('item.description')}
              </h2>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {item.description}
              </p>
            </div>

            <div className="grid gap-4 border-t border-zinc-200/80 pt-5 dark:border-zinc-800 sm:grid-cols-2">
              <Info icon={MapPin} label={t('item.location')}>
                {item.location}
              </Info>
              <Info icon={Calendar} label={t('item.date')}>
                {formatDate(item.item_date, lang)}
              </Info>
              <Info icon={Tag} label={t('item.category')}>
                {t(`category.${item.category}`)}
              </Info>
              <Info icon={User} label={t('item.postedBy')}>
                {item.poster_name}
              </Info>
              <Info icon={Hash} label={t('item.studentId')}>
                {item.poster_student_id}
              </Info>
            </div>
          </div>
        </div>

        {/* Right: contact / claim / owner actions */}
        <div className="space-y-5 lg:col-span-2">
          {/* Contact */}
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
              <Phone className="h-4 w-4 text-zinc-500" />
              {t('item.contact')}
            </h2>
            {item.contact_login_required ? (
              <div className="space-y-3">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('item.loginPrompt')}</p>
                <Link to="/login" state={{ from: location }} className="btn btn-primary w-full">
                  <LogIn className="h-4 w-4" />
                  {t('item.loginButton')}
                </Link>
              </div>
            ) : (
              <p className="break-words rounded-lg border border-zinc-200/80 bg-zinc-100/80 px-3 py-2 text-sm font-medium text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100">
                {item.poster_contact}
              </p>
            )}
          </div>

          {/* Claim form: logged in, not owner, not resolved */}
          {user && !item.is_owner && !resolved && (
            <form onSubmit={submitClaim} className="card space-y-3 p-5" noValidate>
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">{t('claim.title')}</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('claim.help')}</p>

              {claimSent ? (
                <div className="alert-success">{t('claim.success')}</div>
              ) : (
                <>
                  <div>
                    <label htmlFor="claim-message" className="label">
                      {t('claim.message')}
                    </label>
                    <textarea
                      id="claim-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('claim.placeholder')}
                      className="input"
                    />
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t('claim.minHint')}</p>
                  </div>
                  {claimError && <div className="alert-error">{claimError}</div>}
                  <button type="submit" disabled={claimBusy} className="btn btn-primary w-full">
                    {claimBusy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                    {claimBusy ? t('claim.submitting') : t('claim.submit')}
                  </button>
                </>
              )}
            </form>
          )}

          {user && !item.is_owner && resolved && (
            <div className="card p-5 text-sm text-zinc-600 dark:text-zinc-400">{t('claim.closed')}</div>
          )}

          {/* Owner actions */}
          {item.is_owner && (
            <div className="card space-y-3 p-5">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">{t('item.manage')}</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('item.ownerNote')}</p>
              {ownerError && <div className="alert-error">{getErrorMessage(ownerError, t)}</div>}
              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
                {!resolved && (
                  <button
                    type="button"
                    onClick={resolveItem}
                    disabled={ownerBusy}
                    className="btn btn-success flex-1"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t('item.markResolved')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={deleteItem}
                  disabled={ownerBusy}
                  className="btn btn-danger flex-1"
                >
                  <Trash2 className="h-4 w-4" />
                  {t('item.delete')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}