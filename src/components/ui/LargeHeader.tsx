import type { ReactNode } from 'react'

type Props = { title: string; sub?: ReactNode; right?: ReactNode }

/** Шапка корневого экрана: Large Title 34 px. */
export function LargeHeader({ title, sub, right }: Props) {
  return (
    <header className="large-header">
      <div>
        <h1 className="large-header__title">{title}</h1>
        {sub && <p className="large-header__sub">{sub}</p>}
      </div>
      {right}
    </header>
  )
}
