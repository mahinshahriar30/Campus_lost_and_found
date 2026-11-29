import { Loader2 } from 'lucide-react'

export default function Spinner({ className = '' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />
}

export function PageSpinner({ label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-600 dark:text-zinc-400">
      <Spinner className="h-7 w-7 text-zinc-700 dark:text-zinc-300" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  )
}