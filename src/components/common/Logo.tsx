type LogoProps = {
  collapsed?: boolean
}

export const Logo = ({ collapsed = false }: LogoProps) => {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-synapse-500 via-synapse-600 to-synapse-700 text-white shadow-brand dark:shadow-[0_25px_45px_-24px_rgba(8,47,73,0.55)]">
        <svg
          className="h-6 w-6"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 16.5C6 10.701 10.701 6 16.5 6C19.806 6 22.763 7.539 24.736 9.9"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M26 15.5C26 21.299 21.299 26 15.5 26C12.194 26 9.237 24.461 7.264 22.1"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="3.5" fill="currentColor" />
        </svg>
        <span className="absolute inset-0 rounded-2xl bg-white/10 blur-[18px]" aria-hidden />
      </span>
      {!collapsed ? (
        <div className="leading-tight">
          <span className="block font-display text-xl font-semibold tracking-tight text-neutral-900 transition dark:text-neutral-100">
            Synapse
          </span>
          <span className="block text-xs font-medium uppercase tracking-[0.18em] text-synapse-600 dark:text-synapse-300">
            Workspace
          </span>
        </div>
      ) : null}
    </div>
  )
}
