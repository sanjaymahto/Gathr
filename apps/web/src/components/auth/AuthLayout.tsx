import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { GathrLogo } from '../brand/GathrLogo'

type AuthLayoutProps = {
  children: ReactNode
  title: string
  subtitle: ReactNode
  className?: string
}

export const AuthLayout = ({ children, title, subtitle, className = '' }: AuthLayoutProps) => {
  return (
    <div
      className={`flex min-h-screen items-start justify-center overflow-y-auto bg-[#0f0e17] p-4 md:items-center md:p-8 ${className}`.trim()}
    >
      <div className="auth-neo neo my-auto flex w-full max-w-5xl overflow-hidden rounded-2xl">
        <aside className="relative hidden min-h-[32rem] w-[42%] flex-col overflow-hidden p-8 lg:flex">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                'linear-gradient(160deg, rgba(15,14,23,0.35), rgba(15,14,23,0.55)), url(/auth-panel.jpg)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10">
            <Link
              to="/login"
              className="flex items-center gap-2 text-white"
              aria-label="Gathr home"
              tabIndex={0}
            >
              <GathrLogo className="h-9 w-9" />
              <span className="text-lg font-semibold tracking-tight">Gathr</span>
            </Link>
          </div>
        </aside>

        <section className="flex w-full flex-col justify-center bg-[var(--neo-bg)] px-6 py-10 sm:px-10 lg:w-[58%] lg:px-14">
          <div className="mb-8 lg:hidden">
            <Link
              to="/login"
              className="flex items-center gap-2 text-white"
              aria-label="Gathr home"
              tabIndex={0}
            >
              <GathrLogo className="h-8 w-8" />
              <span className="text-lg font-semibold tracking-tight">Gathr</span>
            </Link>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="mt-2 text-sm text-zinc-400">{subtitle}</p>

          <div className="mt-8">{children}</div>
        </section>
      </div>
    </div>
  )
}
