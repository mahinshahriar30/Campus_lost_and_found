import { Link } from 'react-router-dom'
import { Calendar, MapPin, User } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { TypeBadge, StatusBadge } from './Badges.jsx'
import ItemImage from './ItemImage.jsx'
import { formatDate } from '../utils/format.js'

export default function ItemCard({ item }) {
  const { t, lang } = useLanguage()
  return (
    <Link
      to={`/items/${item.id}`}
      className="card group flex flex-col overflow-hidden transition hover:border-zinc-400 dark:hover:border-zinc-700"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800">
        <ItemImage
          src={item.image_url}
          alt={item.title}
          className="h-full w-full transition duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute left-2.5 top-2.5">
          <TypeBadge type={item.type} />
        </div>
        <div className="absolute right-2.5 top-2.5">
          <StatusBadge status={item.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
            {item.title}
          </h3>
          <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-300">
            {t(`category.${item.category}`)}
          </span>
        </div>
        <ul className="mt-auto space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          <li className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="truncate">{item.location}</span>
          </li>
          <li className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            {formatDate(item.item_date, lang)}
          </li>
          <li className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="truncate">
              {item.poster_name} · {item.poster_student_id}
            </span>
          </li>
        </ul>
      </div>
    </Link>
  )
}