// Formats "YYYY-MM-DD" (or "YYYY-MM-DD HH:mm:ss") for the active language.
export function formatDate(value, lang) {
  if (!value) return ''
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return String(value)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const todayISO = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const TYPES = ['Lost', 'Found']
export const CATEGORIES = ['Electronics', 'Documents', 'Accessories', 'Books', 'Others']
export const STATUSES = ['Unclaimed', 'Resolved']
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
