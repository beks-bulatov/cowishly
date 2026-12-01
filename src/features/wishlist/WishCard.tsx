import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { formatPrice, safeHttpUrl, urlDomain } from '../../lib/format'
import { isWant, type Wish } from './api'

const PRIORITY_LABEL: Record<number, string> = { 1: 'низкий', 2: 'средний', 3: 'высокий' }

export function Priority({ value }: { value: number }) {
  const n = Math.min(3, Math.max(1, value))
  return (
    <span className="priority" role="img" aria-label={`Приоритет: ${PRIORITY_LABEL[n]}`}>
      {[1, 2, 3].map((i) => (
        <Icon key={i} name="heart" className={i <= n ? 'is-on' : 'is-off'} />
      ))}
    </span>
  )
}

/** Фото 88×88 или плейсхолдер (нет фото / ссылка ещё не получена). */
export function WishPhoto({ url, muted }: { url: string | null | undefined; muted?: boolean }) {
  const cls = `photo wish__photo${url ? '' : ' photo--empty'}${muted ? ' photo--muted' : ''}`
  return (
    <div className={cls} role="img" aria-label={url ? 'Фото' : 'Без фото'}>
      {url ? <img className="photo__img" src={url} alt="" loading="lazy" decoding="async" /> : <Icon name="image" />}
    </div>
  )
}

type Props = {
  wish: Wish
  photoUrl?: string | null
  /** mine — свой список (тап = редактирование, никаких признаков брони); partner — список партнёра */
  mode: 'mine' | 'partner'
  /** Только partner: эту вещь дарю я */
  reservedByMe?: boolean
  /** Только partner: идёт запрос брони/отмены */
  pending?: boolean
  onEdit?: (w: Wish) => void
  onReserve?: (w: Wish) => void
  onCancelReserve?: (w: Wish) => void
}

export function WishCard({ wish, photoUrl, mode, reservedByMe = false, pending = false, onEdit, onReserve, onCancelReserve }: Props) {
  const received = !isWant(wish)
  const href = safeHttpUrl(wish.url)
  const domain = href ? urlDomain(href) : null
  const showGift = mode === 'partner' && !received && reservedByMe

  const cls = ['card', 'wish', received ? 'wish--received' : '', showGift ? 'wish--mine-gift' : ''].filter(Boolean).join(' ')

  return (
    <article className={cls}>
      <div className="wish__row">
        <WishPhoto url={photoUrl} muted={received} />
        <div className="wish__body">
          <h3 className="wish__title">{wish.title}</h3>
          {wish.price_kzt != null ? (
            <div>
              <span className="wish__price">{formatPrice(wish.price_kzt)}</span>
              {domain && <span className="wish__domain"> · {domain}</span>}
            </div>
          ) : (
            <div className="wish__price--none">
              Цена не указана
              {domain && <span className="wish__domain"> · {domain}</span>}
            </div>
          )}
          <div className="wish__meta">
            <Priority value={wish.priority} />
            {received && <span className="badge badge--done">Получил(а)</span>}
          </div>
        </div>
      </div>

      {mode === 'mine' && onEdit && (
        <button type="button" className="wish__hit" aria-label={`Изменить «${wish.title}»`} onClick={() => onEdit(wish)} />
      )}

      {href && (
        <a className="icon-btn wish__link" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Открыть ссылку на ${domain ?? 'товар'}`}>
          <Icon name="external" size={20} />
        </a>
      )}

      {mode === 'partner' && !received && !reservedByMe && (
        <Button
          variant="secondary"
          size="sm"
          block
          icon="gift"
          loading={pending}
          loadingText="Бронируем…"
          onClick={() => onReserve?.(wish)}
        >
          Беру на себя
        </Button>
      )}
      {showGift && (
        <div className="gift-strip">
          <span>
            <Icon name="gift" size={20} />
            Вы дарите это
          </span>
          <Button variant="ghost" size="sm" loading={pending} loadingText="Отменяем…" onClick={() => onCancelReserve?.(wish)}>
            Отменить
          </Button>
        </div>
      )}
    </article>
  )
}

export function WishSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="list mt-6" aria-busy="true" aria-label="Загрузка">
      {Array.from({ length: count }, (_, i) => (
        <div className="card wish" key={i}>
          <div className="wish__row">
            <div className="sk" style={{ width: 88, height: 88, borderRadius: 16 }} />
            <div className="wish__body" style={{ gap: 10, paddingTop: 4 }}>
              <div className="sk sk-line" style={{ width: '80%' }} />
              <div className="sk sk-line" style={{ width: '45%' }} />
              <div className="sk sk-line" style={{ width: '60%', height: 20, borderRadius: 999 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
