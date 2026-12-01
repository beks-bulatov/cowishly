import type { ReactNode } from 'react'

const LOGO = `${import.meta.env.BASE_URL}icon.svg`

/** Экран без таб-бара: логотип, название, карточка формы. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app app--auth">
      <main className="screen screen--no-tabbar">
        <div className="auth">
          <div className="auth__brand">
            <img className="auth__logo" src={LOGO} alt="" width={80} height={80} />
            <div className="auth__name">Cowishly</div>
            <p className="auth__tagline">Желания, поездки и планы — на двоих</p>
          </div>
          <div className="auth__card">{children}</div>
        </div>
      </main>
    </div>
  )
}
