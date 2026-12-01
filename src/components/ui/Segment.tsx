type Option<T extends string> = { value: T; label: string; count?: number }

type Props<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** Сегмент «Мой / Анель», «Хотим / Сделали». */
export function Segment<T extends string>({ options, value, onChange, label }: Props<T>) {
  return (
    <div className="segment" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segment__btn"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count != null && <span className="segment__count">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
