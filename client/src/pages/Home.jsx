import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { Inbox, Plus, Search, SearchCheck } from 'lucide-react'
import api from '../api/axios'
import ItemCard from '../components/ItemCard.jsx'
import { PageSpinner } from '../components/Spinner.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { getErrorMessage } from '../utils/errors.js'
import { CATEGORIES, STATUSES, TYPES } from '../utils/format.js'

const pill = (active) =>
  `rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
    active
      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
      : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-200'
  }`

export default function Home() {
  const { t } = useLanguage()
  const [filters, setFilters] = useState({ type: 'All', category: 'All', status: 'All' })
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState(null)

  // Real-time search: wait briefly after typing stops.
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(id)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    const params = {}
    if (filters.type !== 'All') params.type = filters.type
    if (filters.category !== 'All') params.category = filters.category
    if (filters.status !== 'All') params.status = filters.status
    if (search) params.search = search

    api
      .get('/items', { params, signal: controller.signal })
      .then(({ data }) => setItems(data.items))
      .catch((err) => {
        if (axios.isCancel(err) || err.code === 'ERR_CANCELED') return
        setError(err)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [filters, search])

  // Free hosting can take a few seconds to wake up - tell the user.
  useEffect(() => {
    if (!loading) {
      setSlow(false)
      return
    }
    const id = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(id)
  }, [loading])

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))
  const hasFilters =
    filters.type !== 'All' || filters.category !== 'All' || filters.status !== 'All' || searchInput
  const clearFilters = () => {
    setFilters({ type: 'All', category: 'All', status: 'All' })
    setSearchInput('')
  }

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <section className="card flex flex-col justify-between gap-6 px-6 py-8 sm:flex-row sm:items-end sm:px-8">
        <div className="max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
            {t('hero.title')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
            {t('hero.subtitle')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link to="/post?type=Lost" className="btn btn-primary">
            <Plus className="h-4 w-4" />
            {t('hero.reportLost')}
          </Link>
          <Link to="/post?type=Found" className="btn btn-secondary">
            <SearchCheck className="h-4 w-4" />
            {t('hero.reportFound')}
          </Link>
        </div>
      </section>

      {/* Filters */}
      <section className="card space-y-4 p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('filter.search')}
            className="input !pl-9"
            aria-label={t('filter.search')}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', ...TYPES].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter('type', type)}
              className={pill(filters.type === type)}
            >
              {type === 'All' ? t('filter.all') : t(`type.${type}`)}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category">
              {t('filter.category')}
            </label>
            <select
              id="category"
              value={filters.category}
              onChange={(e) => setFilter('category', e.target.value)}
              className="input"
            >
              <option value="All">{t('filter.all')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`category.${c}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">{t('filter.status')}</span>
            <div className="flex flex-wrap gap-2">
              {['All', ...STATUSES].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter('status', s)}
                  className={pill(filters.status === s)}
                >
                  {s === 'All' ? t('filter.all') : t(`status.${s}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      {loading ? (
        <PageSpinner label={slow ? t('board.waking') : t('common.loading')} />
      ) : error ? (
        <div className="alert-error">{getErrorMessage(error, t)}</div>
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <Inbox className="h-10 w-10 text-zinc-400 dark:text-zinc-600" />
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {t('board.emptyTitle')}
          </h2>
          <p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">{t('board.emptyHint')}</p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn btn-secondary mt-1">
              {t('filter.clear')}
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {t('board.count', { n: items.length })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}