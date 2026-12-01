import type { CSSProperties } from 'react'

type Props = { width?: CSSProperties['width']; height?: CSSProperties['height']; radius?: CSSProperties['borderRadius']; className?: string }

/** Мерцающая заглушка; при prefers-reduced-motion — без анимации. */
export function Skeleton({ width, height = 14, radius, className }: Props) {
  return <div className={`sk${className ? ` ${className}` : ''}`} style={{ width, height, borderRadius: radius }} aria-hidden="true" />
}
