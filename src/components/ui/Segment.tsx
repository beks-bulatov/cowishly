type Option<T extends string> = { value: T; label: string; count?: number; disabled?: boolean }

type Props<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Подпись для VoiceOver (если нет labelledBy) */
  label?: string
  labelledBy?: string
  /** form — сегмент внутри формы (приоритет, статус): radiogroup без внешних отступов */
  variant?: 'default' | 'form'
}

/** Сегмент «Мой / Анель», «Хотим / Сделали», в формах — «Низкий / Средний / Высокий». */
export function Segment<T extends string>({ options, value, onChange, label, labelledBy, variant = 'default' }: Props<T>) {
  const isForm = variant === 'form'
  return (
    <div
      className={`segment${isForm ? ' segment--in-form' : ''}`}
      role={isForm ? 'radiogroup' : 'group'}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
    >
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            className="segment__btn"
            role={isForm ? 'radio' : undefined}
            aria-checked={isForm ? on : undefined}
            aria-pressed={isForm ? undefined : on}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.label}
            {o.count != null && <span className="segment__count">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
