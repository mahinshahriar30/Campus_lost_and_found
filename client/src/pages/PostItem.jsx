import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, ImagePlus, Send, X } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { getErrorMessage } from '../utils/errors.js'
import { ALLOWED_IMAGE_TYPES, CATEGORIES, MAX_IMAGE_BYTES, TYPES, todayISO } from '../utils/format.js'

export default function PostItem() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const fileInput = useRef(null)

  const [form, setForm] = useState({
    type: TYPES.includes(params.get('type')) ? params.get('type') : 'Lost',
    title: '',
    category: 'Others',
    location: '',
    date: todayISO(),
    description: '',
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [createdItem, setCreatedItem] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const pickFile = (picked) => {
    if (!picked) return
    if (!ALLOWED_IMAGE_TYPES.includes(picked.type)) {
      setErrors((er) => ({ ...er, image: t('val.imageType') }))
      return
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setErrors((er) => ({ ...er, image: t('val.imageSize') }))
      return
    }
    setErrors((er) => ({ ...er, image: undefined }))
    setFile(picked)
  }

  const removeFile = () => {
    setFile(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = t('val.required')
    if (!form.location.trim()) e.location = t('val.required')
    if (!form.date) e.date = t('val.required')
    if (!form.description.trim()) e.description = t('val.required')
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    setServerError('')
    const found = validate()
    setErrors((prev) => ({ image: prev.image, ...found }))
    if (Object.keys(found).length) return

    const body = new FormData()
    body.append('title', form.title.trim())
    body.append('type', form.type)
    body.append('category', form.category)
    body.append('location', form.location.trim())
    body.append('date', form.date)
    body.append('description', form.description.trim())
    if (file) body.append('image', file)

    setBusy(true)
    try {
      const { data } = await api.post('/items', body)
      setCreatedItem(data.item)
    } catch (err) {
      setServerError(getErrorMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  const fieldError = (key) =>
    errors[key] ? <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors[key]}</p> : null

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        {t('post.title')}
      </h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t('post.subtitle')}</p>

      {createdItem && (
        <div className="card mt-5 space-y-3 border-zinc-300 bg-zinc-50/90 p-5 dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {createdItem.approval_status === 'Approved'
                  ? 'Post published to the board'
                  : 'Submitted for admin approval'}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {createdItem.approval_status === 'Approved'
                  ? 'Your listing is live on the campus board.'
                  : 'An administrator will review your post before it appears publicly on the board. You can track its status in your dashboard.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to="/dashboard" className="btn btn-primary !px-3.5 !py-1.5 text-sm">
              Go to Dashboard
            </Link>
            {(user?.role === 'admin' || createdItem.approval_status === 'Approved') && (
              <Link to={`/items/${createdItem.id}`} className="btn btn-secondary !px-3.5 !py-1.5 text-sm">
                View Post
              </Link>
            )}
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="card mt-5 space-y-5 p-5 sm:p-6">
        <div>
          <span className="label">{t('post.type')}</span>
          <div className="grid grid-cols-2 gap-2.5">
            {TYPES.map((type) => {
              const active = form.type === type
              const activeStyle =
                type === 'Lost'
                  ? 'border-red-300 bg-red-50/90 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                  : 'border-emerald-300 bg-emerald-50/90 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type }))}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? activeStyle
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  {t(`post.type${type}`)}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label htmlFor="title" className="label">
            {t('post.itemTitle')}
          </label>
          <input
            id="title"
            value={form.title}
            onChange={update('title')}
            maxLength={150}
            placeholder={t('post.titlePlaceholder')}
            className="input"
          />
          {fieldError('title')}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="label">
              {t('post.category')}
            </label>
            <select id="category" value={form.category} onChange={update('category')} className="input">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`category.${c}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="date" className="label">
              {t('post.date')}
            </label>
            <input id="date" type="date" value={form.date} onChange={update('date')} className="input" />
            {fieldError('date')}
          </div>
        </div>

        <div>
          <label htmlFor="location" className="label">
            {t('post.location')}
          </label>
          <input
            id="location"
            value={form.location}
            onChange={update('location')}
            maxLength={200}
            placeholder={t('post.locationPlaceholder')}
            className="input"
          />
          {fieldError('location')}
        </div>

        <div>
          <label htmlFor="description" className="label">
            {t('post.description')}
          </label>
          <textarea
            id="description"
            rows={4}
            value={form.description}
            onChange={update('description')}
            placeholder={t('post.descriptionPlaceholder')}
            className="input"
          />
          {fieldError('description')}
        </div>

        <div>
          <span className="label">{t('post.image')}</span>
          {preview ? (
            <div className="relative overflow-hidden rounded-xl border border-zinc-200/90 dark:border-zinc-800">
              <img
                src={preview}
                alt={t('post.preview')}
                className="max-h-72 w-full bg-zinc-100/80 object-contain dark:bg-zinc-950/60"
              />
              <button
                type="button"
                onClick={removeFile}
                className="absolute right-2.5 top-2.5 flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-900/85 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-900"
              >
                <X className="h-4 w-4" />
                {t('post.removeImage')}
              </button>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInput.current?.click()}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInput.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                pickFile(e.dataTransfer.files?.[0])
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center transition ${
                dragging
                  ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800/80'
                  : 'border-zinc-300 bg-zinc-50/50 hover:bg-zinc-100/70 dark:border-zinc-700 dark:bg-zinc-950/40 dark:hover:bg-zinc-900/70'
              }`}
            >
              <ImagePlus className="h-7 w-7 text-zinc-500 dark:text-zinc-400" />
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('post.dropHere')}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('post.imageHint')}</p>
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {fieldError('image')}
        </div>

        {serverError && <div className="alert-error">{serverError}</div>}

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          {busy ? t('post.submitting') : t('post.submit')}
        </button>
      </form>
    </div>
  )
}