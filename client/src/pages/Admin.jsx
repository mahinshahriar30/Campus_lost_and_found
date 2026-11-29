import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  Calendar,
  CheckCircle2,
  Hash,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  XCircle,
} from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { ClaimBadge, StatusBadge, TypeBadge } from '../components/Badges.jsx'
import ItemImage from '../components/ItemImage.jsx'
import { PageSpinner } from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'
import { formatDate } from '../utils/format.js'

function ApprovalBadge({ status }) {
  const cls =
    status === 'Approved'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
      : status === 'Rejected'
        ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
        : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
  return <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${cls}`}>{status}</span>
}

export default function Admin() {
  const { user: currentUser } = useAuth()
  const { t, lang } = useLanguage()

  const [tab, setTab] = useState('items')
  const [approvalFilter, setApprovalFilter] = useState('All')

  const [stats, setStats] = useState(null)
  const [items, setItems] = useState([])
  const [claims, setClaims] = useState([])
  const [users, setUsers] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busyKey, setBusyKey] = useState('')

  const loadAll = useCallback(async () => {
    setError(null)
    try {
      const [overviewRes, itemsRes, claimsRes, usersRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/items'),
        api.get('/admin/claims'),
        api.get('/admin/users'),
      ])
      setStats(overviewRes.data.stats)
      setItems(itemsRes.data.items || [])
      setClaims(claimsRes.data.claims || [])
      setUsers(usersRes.data.users || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const runAction = async (key, fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusyKey(key)
    setActionError(null)
    try {
      await fn()
      await loadAll()
    } catch (err) {
      setActionError(err)
    } finally {
      setBusyKey('')
    }
  }

  const visibleItems =
    approvalFilter === 'All'
      ? items
      : items.filter((item) => item.approval_status === approvalFilter)

  const tabs = [
    {
      key: 'items',
      label: 'Posts',
      count: items.filter((i) => i.approval_status === 'Pending').length,
      highlight: items.some((i) => i.approval_status === 'Pending'),
    },
    { key: 'claims', label: 'Claims', count: claims.length },
    { key: 'users', label: 'Users', count: users.length },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Admin Moderation
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Approve or reject incoming posts, manage claims, and moderate user accounts.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Pending Posts', value: stats.pending_items },
            { label: 'Approved Posts', value: stats.approved_items },
            { label: 'Pending Claims', value: stats.pending_claims },
            { label: 'Total Users', value: stats.total_users },
            { label: 'Blocked Users', value: stats.blocked_users },
          ].map((card) => (
            <div key={card.label} className="card p-4">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{card.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      )}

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
          {/* POSTS TAB */}
          {tab === 'items' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['All', 'Pending', 'Approved', 'Rejected'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setApprovalFilter(f)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      approvalFilter === f
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {visibleItems.length === 0 ? (
                <div className="card p-10 text-center text-sm text-zinc-600 dark:text-zinc-400">
                  No posts match this filter.
                </div>
              ) : (
                <ul className="space-y-3">
                  {visibleItems.map((item) => {
                    const busy = busyKey.startsWith(`item-${item.id}-`)
                    return (
                      <li key={item.id} className="card flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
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
                            <ApprovalBadge status={item.approval_status} />
                            <StatusBadge status={item.status} />
                          </div>
                          <Link
                            to={`/items/${item.id}`}
                            className="block truncate font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                          >
                            {item.title}
                          </Link>
                          <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                            {item.description}
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3.5 w-3.5" />
                              {item.poster_name} ({item.poster_student_id})
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {item.location}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDate(item.item_date, lang)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 lg:shrink-0">
                          {item.approval_status !== 'Approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(`item-${item.id}-approve`, () =>
                                  api.patch(`/admin/items/${item.id}/approval`, {
                                    approval_status: 'Approved',
                                  })
                                )
                              }
                              className="btn btn-success !px-3 !py-1.5 text-xs"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Approve
                            </button>
                          )}
                          {item.approval_status !== 'Rejected' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(`item-${item.id}-reject`, () =>
                                  api.patch(`/admin/items/${item.id}/approval`, {
                                    approval_status: 'Rejected',
                                  })
                                )
                              }
                              className="btn btn-secondary !px-3 !py-1.5 text-xs"
                            >
                              <XCircle className="h-4 w-4" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                `item-${item.id}-delete`,
                                () => api.delete(`/admin/items/${item.id}`),
                                'Delete this post permanently?'
                              )
                            }
                            className="btn btn-danger !px-3 !py-1.5 text-xs"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {/* CLAIMS TAB */}
          {tab === 'claims' &&
            (claims.length === 0 ? (
              <div className="card p-10 text-center text-sm text-zinc-600 dark:text-zinc-400">
                No claims submitted yet.
              </div>
            ) : (
              <ul className="space-y-3">
                {claims.map((c) => {
                  const busy = busyKey.startsWith(`claim-${c.id}-`)
                  return (
                    <li key={c.id} className="card space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            Claim on Item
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

                      <p className="whitespace-pre-line break-words rounded-lg border border-zinc-200/80 bg-zinc-100/80 p-3 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
                        {c.message}
                      </p>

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
                          {formatDate(c.created_at, lang)}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              `claim-${c.id}-delete`,
                              () => api.delete(`/admin/claims/${c.id}`),
                              'Delete this claim?'
                            )
                          }
                          className="btn btn-danger !px-3 !py-1.5 text-xs"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Claim
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ))}

          {/* USERS TAB */}
          {tab === 'users' && (
            <ul className="space-y-3">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id
                const busy = busyKey.startsWith(`user-${u.id}-`)
                return (
                  <li
                    key={u.id}
                    className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {u.name}
                        </span>
                        <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-300">
                          {u.role}
                        </span>
                        {Boolean(u.is_blocked) && (
                          <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                            Blocked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {u.email} · ID: {u.student_id} · {u.contact_info}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() =>
                          runAction(`user-${u.id}-role`, () =>
                            api.patch(`/admin/users/${u.id}/role`, {
                              role: u.role === 'admin' ? 'user' : 'admin',
                            })
                          )
                        }
                        className="btn btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        {u.role === 'admin' ? (
                          <>
                            <Shield className="h-4 w-4" />
                            Demote
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-4 w-4" />
                            Make Admin
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() =>
                          runAction(`user-${u.id}-block`, () =>
                            api.patch(`/admin/users/${u.id}/block`, {
                              is_blocked: !Boolean(u.is_blocked),
                            })
                          )
                        }
                        className={`btn !px-3 !py-1.5 text-xs ${
                          Boolean(u.is_blocked) ? 'btn-success' : 'btn-danger'
                        }`}
                      >
                        <Ban className="h-4 w-4" />
                        {Boolean(u.is_blocked) ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}