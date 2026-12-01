type Props = { kind: string; children: string; onImage?: boolean }

/** Бейдж статуса: точка + текст 12/600. kind — класс модификатора: badge--want|done|dream|plan. */
export function Badge({ kind, children, onImage = false }: Props) {
  return <span className={`badge ${kind}${onImage ? ' badge--on-image' : ''}`}>{children}</span>
}
