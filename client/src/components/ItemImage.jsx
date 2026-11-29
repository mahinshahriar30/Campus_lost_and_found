import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'

// Shows the item photo, or a clean placeholder when missing / broken.
export default function ItemImage({ src, alt, className = '', compact = false }) {
  const { t } = useLanguage()
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-zinc-100/80 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-500 ${className}`}
      >
        <ImageOff className={compact ? 'h-4 w-4' : 'h-8 w-8'} />
        {!compact && <span className="text-xs font-medium">{t('item.noImage')}</span>}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  )
}