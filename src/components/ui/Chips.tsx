import { useEffect, useRef } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

export type ChipOption<T extends string> = { value: T; label: string; icon?: IconName; count?: number }

type Props<T extends string> = {
  options: ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}

/** Фильтр-чипы: пилюля 36 px, тап-зона 44, горизонтальный скролл. Выбранный — тёмный. */
export function Chips<T extends string>({ options, value, onChange, label, className }: Props<T>) {
  const rowRef = useRef<HTMLDivElement>(null)

  // Выбранный чип (например, из адреса ?cat=shopping) — в зону видимости.
  useEffect(() => {
    const row = rowRef.current
    const el = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !el) return
    const left = el.offsetLeft - row.offsetLeft
    if (left < row.scrollLeft || left + el.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = Math.max(0, left - 16)
    }
  }, [value])

  return (
    <div ref={rowRef} className={`chips${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          <span className="chip__in">
            {o.icon && <Icon name={o.icon} size={18} />}
            {o.label}
            {o.count != null && <span className="chip__count">{o.count}</span>}
          </span>
        </button>
      ))}
    </div>
  )
}
