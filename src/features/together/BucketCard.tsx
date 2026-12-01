import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDate } from '../../lib/format'
import type { AvatarTone, Profile } from '../../profiles/context'
import type { BucketItem } from './api'
import { asBucketStatus, BUCKET_CATEGORY, isBucketCategory } from './labels'

type Props = {
  item: BucketItem
  /** Автор (profiles по created_by); null — неизвестен / аккаунт удалён */
  author: Profile | null
  authorTone: AvatarTone
  /** Идёт переключение статуса этой карточки */
  pending?: boolean
  onToggle: (item: BucketItem) => void
  onEdit: (item: BucketItem) => void
}

/** Карточка «Вместе»: кружок-чекбокс («Сделали» в один тап), название, заметка, категория, автор / дата. */
export function BucketCard({ item, author, authorTone, pending = false, onToggle, onEdit }: Props) {
  const done = asBucketStatus(item.status) === 'done'
  const cat = isBucketCategory(item.category) ? BUCKET_CATEGORY[item.category] : null
  return (
    <article className={`card bucket${done ? ' bucket--done' : ''}`}>
      <button
        type="button"
        className="check"
        aria-pressed={done}
        aria-label={done ? `Вернуть в «Хотим»: ${item.title}` : `Отметить «Сделали»: ${item.title}`}
        disabled={pending}
        onClick={() => onToggle(item)}
      >
        <span className="check__box">
          <Icon name="check" />
        </span>
      </button>
      <div className="bucket__body">
        <h3 className="bucket__title">{item.title}</h3>
        {item.note && <p className="bucket__note">{item.note}</p>}
        <div className="bucket__foot">
          {cat ? (
            <span className="cat">
              <Icon name={cat.icon} />
              {cat.label}
            </span>
          ) : (
            <span />
          )}
          {done ? (
            <span className="author">{item.done_at ? formatDate(item.done_at) : '—'}</span>
          ) : author ? (
            <span className="author">
              <Avatar name={author.display_name} size="sm" tone={authorTone} path={author.avatar_path} />
              <span className="author__name">{author.display_name}</span>
            </span>
          ) : (
            <span className="author">—</span>
          )}
        </div>
      </div>
      <button type="button" className="card-hit" aria-label={`Изменить «${item.title}»`} onClick={() => onEdit(item)} />
    </article>
  )
}

export function BucketSkeleton() {
  return (
    <div className="list mt-4" aria-busy="true" aria-label="Загрузка">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="card bucket">
          <span className="flex justify-center">
            <Skeleton width={28} height={28} radius="50%" />
          </span>
          <div className="bucket__body sk-stack">
            <Skeleton className="sk-line" width="70%" height={16} />
            <Skeleton className="sk-line" width="90%" />
            <Skeleton className="sk-line" width="35%" />
          </div>
        </div>
      ))}
    </div>
  )
}
