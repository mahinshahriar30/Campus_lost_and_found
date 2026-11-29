import { useLanguage } from '../context/LanguageContext.jsx'

const base = 'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium tracking-wide'

export function TypeBadge({ type }) {
  const { t } = useLanguage()
  const color =
    type === 'Lost'
      ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
  return <span className={`${base} ${color}`}>{t(`type.${type}`)}</span>
}

export function StatusBadge({ status }) {
  const { t } = useLanguage()
  const color =
    status === 'Resolved'
      ? 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
      : 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300'
  return <span className={`${base} ${color}`}>{t(`status.${status}`)}</span>
}

export function ClaimBadge({ status }) {
  const { t } = useLanguage()
  const colors = {
    Pending: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300',
    Approved: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300',
    Rejected: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300',
  }
  return <span className={`${base} ${colors[status] || colors.Pending}`}>{t(`claimStatus.${status}`)}</span>
}