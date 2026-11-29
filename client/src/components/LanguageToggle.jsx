import { useLanguage } from '../context/LanguageContext.jsx'

const OPTIONS = [
  { value: 'en', label: 'EN' },
  { value: 'bn', label: 'বাংলা' },
]

export default function LanguageToggle() {
  const { lang, setLang, t } = useLanguage()
  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className="inline-flex rounded-lg border border-zinc-200/90 bg-zinc-100/80 p-0.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900"
    >
      {OPTIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => setLang(value)}
          aria-pressed={lang === value}
          className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
            lang === value
              ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}