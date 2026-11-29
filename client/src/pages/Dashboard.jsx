import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, CheckCircle2, Hash, Inbox, Info, Phone, Trash2, User, XCircle } from 'lucide-react'
import api from '../api/axios'
import { useLanguage } from '../context/LanguageContext.jsx'
import { ClaimBadge, StatusBadge, TypeBadge } from '../components/Badges.jsx'
import ItemImage from '../components/ItemImage.jsx'
import { PageSpinner } from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'
import { formatDate } from '../utils/format.js'

function ApprovalPill({ status }) {
  const styles =
    status === 'Approved'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
      : status === 'Rejected'
        ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
        : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
  return (
    <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${styles}`}>
      {status}
    </span>
  )
}

function Empty({ icon: Icon = Inbox, children }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center text-zinc-600 dark:text-zinc-400">
      <Icon className="h-9 w-9 text-zinc-400 dark:text-zinc-600" />
      <p className="max-w-sm text-sm">{children}</p>
    </div>
  )
}

export default function Dashboard() {
  const { t, lang } = useLanguage()
  const [tab, setTab] = useState('items')

  const [items, setItems] = useState([])
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busyKey, setBusyKey] = useState('')

  const [mine, setMine] = useState({ state: 'idle', claims: [] })

  const loadAll = useCallback(async () => {
    setError(null)
    try {
      const [itemsRes, claimsRes] = await Promise.all([
        api.get('/items/mine'),
        api.get('/claims/my-items'),
      ])
      setItems(itemsRes.data.items)
      setClaims(claimsRes.data.claims)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  useEffect(() => {
    if (tab !== 'mine' || mine.state !== 'idle') return
    setMine({ state: 'loading', claims: [] })
    api
      .get('/claims/mine')
      .then(({ data }) => setMine({ state: 'ready', claims: data.claims || [] }))
      .catch((err) =>
        setMine({ state: err.response?.status === 404 ? 'unavailable' : 'error', claims: [] })
      )
  }, [tab, mine.state])

  const resolveItem = async (id) => {
    setBusyKey(`item-${id}`)
    setActionError(null)
    try {
      await api.patch(`/items/${id}/resolve`)
      await loadAll()
    } catch (err) {
      setActionError(err)
    } finally {
      setBusyKey('')
    }
  }

  const deleteItem = async (id) => {
    if (!window.confirm(t('item.confirmDelete'))) return
    setBusyKey(`item-${id}`)
    setActionError(null)
    try {
      await api.delete(`/items/${id}`)
      await loadAll()
    } catch (err) {
      setActionError(err)
    } finally {
      setBusyKey('')
    }
  }

  const reviewClaim = async (id, status) => {
    setBusyKey(`claim-${id}`)
    setActionError(null)
    try {
      await api.patch(`/claims/${id}/status`, { status })
      await loadAll()
    } catch (err) {
      setActionError(err)
    } finally {
      setBusyKey('')
    }
  }

  const pending = claims.filter((c) => c.status === 'Pending').length
  const tabs = [
    { key: 'items', label: t('dash.myItems'), count: items.length },
    { key: 'claims', label: t('dash.incomingClaims'), count: pending, highlight: pending > 0 },
    { key: 'mine', label: t('dash.mySubmitted') },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {t('dash.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t('dash.subtitle')}</p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-zinc-200/90 dark:border-zinc-800">
        {tabs.map(({ key, label, count, highlight }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === key
                ? 'border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100'
                : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {label}
            {count !== undefined && (
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                  highlight
                    ? 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-300'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {actionError && <div className="alert-error">{getErrorMessage(actionError, t)}</div>}

      {loading ? (
        <PageSpinner label={t('common.loading')} />
      ) : error ? (
        <div className="alert-error">{getErrorMessage(error, t)}</div>
      ) : (
        <>
          {tab === 'items' &&
            (items.length === 0 ? (
              <Empty>
                {t('dash.noItems')}{' '}
                <Link
                  to="/post"
                  className="font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700 dark:text-zinc-100 dark:hover:text-zinc-300"
                >
                  {t('nav.post')}
                </Link>
              </Empty>
            ) : (
              <ul className="space-y-3">
                {items.map((item) => {
                  const busy = busyKey === `item-${item.id}`
                  return (
                    <li key={item.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <Link to={`/items/${item.id}`} className="shrink-0">
                        <ItemImage
                          src={item.image_url}
                          alt={item.title}
                          compact
                          className="h-20 w-full overflow-hidden rounded-lg border border-zinc-200/80 dark:border-zinc-800 sm:w-28"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <TypeBadge type={item.type} />
                          <ApprovalPill status={item.approval_status} />
                          <StatusBadge status={item.status} />
                        </div>
                        <Link
                          to={`/items/${item.id}`}
                          className="block truncate font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                        >
                          {item.title}
                        </Link>
                        <p className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                          {formatDate(item.item_date, lang)} · {t(`category.${item.category}`)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {item.status !== 'Resolved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => resolveItem(item.id)}
                            className="btn btn-success !px-3 !py-1.5"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            {t('dash.resolve')}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => deleteItem(item.id)}
                          className="btn btn-danger !px-3 !py-1.5"
                        >
                          <Trash2 className="h-4 w-4" />
                          {t('dash.delete')}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ))}

          {tab === 'claims' &&
            (claims.length === 0 ? (
              <Empty>{t('dash.noClaims')}</Empty>
            ) : (
              <ul className="space-y-3">
                {claims.map((c) => {
                  const busy = busyKey === `claim-${c.id}`
                  return (
                    <li key={c.id} className="card space-y-4 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            {t('dash.claimOn')}
                          </p>
                          <Link
                            to={`/items/${c.item_id}`}
                            className="font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                          >
                            {c.item_title}
                          </Link>
                        </div>
                        <div className="flex items-center gap-2">
                          <TypeBadge type={c.item_type} />
                          <ClaimBadge status={c.status} />
                        </div>
                      </div>

                      <div>
                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          {t('dash.proof')}
                        </p>
                        <p className="whitespace-pre-line break-words rounded-lg border border-zinc-200/80 bg-zinc-100/80 p-3 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
                          {c.message}
                        </p>
                      </div>

                      <div className="grid gap-2 text-sm text-zinc-700 dark:text-zinc-300 sm:grid-cols-3">
                        <p className="flex items-center gap-1.5">
                          <User className="h-4 w-4 text-zinc-500" />
                          {c.claimant_name}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Hash className="h-4 w-4 text-zinc-500" />
                          {c.claimant_student_id}
                        </p>
                        <p className="flex items-center gap-1.5 break-all">
                          <Phone className="h-4 w-4 shrink-0 text-zinc-500" />
                          {c.claimant_contact}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t('dash.submittedOn', { date: formatDate(c.created_at, lang) })}
                        </span>
                        {c.status === 'Pending' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => reviewClaim(c.id, 'Approved')}
                              className="btn btn-success !px-3 !py-1.5"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {t('dash.approve')}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => reviewClaim(c.id, 'Rejected')}
                              className="btn btn-danger !px-3 !py-1.5"
                            >
                              <XCircle className="h-4 w-4" />
                              {t('dash.reject')}
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ))}

          {tab === 'mine' && (
            <>
              {mine.state === 'loading' && <PageSpinner label={t('common.loading')} />}
              {mine.state === 'unavailable' && <Empty icon={Info}>{t('dash.mineUnavailable')}</Empty>}
              {mine.state === 'error' && <div className="alert-error">{t('err.generic')}</div>}
              {mine.state === 'ready' &&
                (mine.claims.length === 0 ? (
                  <Empty>{t('dash.noSubmitted')}</Empty>
                ) : (
                  <ul className="space-y-3">
                    {mine.claims.map((c) => (
                      <li key={c.id} className="card space-y-2 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {c.item_id ? (
                            <Link
                              to={`/items/${c.item_id}`}
                              className="font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                            >
                              {c.item_title}
                            </Link>
                          ) : (
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {c.item_title}
                            </span>
                          )}
                          <ClaimBadge status={c.status} />
                        </div>
                        <p className="whitespace-pre-line break-words text-sm text-zinc-700 dark:text-zinc-300">
                          {c.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                ))}
            </>
          )}
        </>
      )}
    </div>
  )
}