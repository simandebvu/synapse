import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTheme, type ThemeSetting } from '@/hooks/useTheme'

type ThemeOption = {
  value: ThemeSetting
  label: string
  description: string
  icon: ReactNode
}

const themeOptions: ThemeOption[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright interface for daytime work',
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v2.25m6.364.386l-1.59 1.59M21 12h-2.25m-.386 6.364-1.59-1.59M12 18.75V21m-4.774-3.226l-1.59 1.59M5.25 12H3m3.226-4.774-1.59-1.59M16.5 12a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
        />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Dimmed palette for low light',
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1111.21 3a7 7 0 109.79 9.79z"
        />
      </svg>
    ),
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follow operating system preference',
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M6.633 10.5c.806-2.117 2.775-3.75 5.367-3.75s4.561 1.633 5.367 3.75m-5.367-6V3m0 18v-1.5m8.004-5.25H21m-2.25-3.75l1.06-1.06M4.5 12.75H3m2.25-3.75l-1.06-1.06M18.75 15l1.06 1.06M5.25 15l-1.06 1.06"
        />
      </svg>
    ),
  },
  {
    value: 'high-contrast',
    label: 'High contrast',
    description: 'Highest contrast for low-vision support',
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a9 9 0 109 9H12z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
]

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const activeOption = themeOptions.find((option) => option.value === theme) ?? themeOptions[0]

  return (
    <div className="relative" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white/70 px-3 py-2 text-sm font-medium text-neutral-700 shadow-sm transition hover:border-primary-200 hover:text-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:text-white hc-surface"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200 hc-chip hc-chip--fill">
          {activeOption.icon}
        </span>
        <span className="hidden sm:inline">{activeOption.label}</span>
        <svg
          className={`h-4 w-4 text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 011.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
        <span className="sr-only">Toggle theme</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          id={menuId}
          className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-neutral-200 bg-white/90 backdrop-blur shadow-lg dark:border-neutral-700 dark:bg-neutral-900/90 hc-surface"
        >
          <div className="p-2">
            {themeOptions.map((option) => {
              const isActive = option.value === theme
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => {
                    setTheme(option.value)
                    setIsOpen(false)
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition focus:outline-none ${
                    isActive
                      ? 'bg-primary-50/80 text-primary-700 dark:bg-primary-500/20 dark:text-primary-100 hc-surface--active'
                      : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 hc-chip ${
                      isActive ? 'hc-chip--fill hc-icon-accent' : ''
                    }`}
                  >
                    {option.icon}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        isActive ? 'hc-on-accent' : ''
                      }`}
                    >
                      {option.label}
                    </p>
                    <p
                      className={`text-xs text-neutral-500 dark:text-neutral-400 ${
                        isActive ? 'hc-on-accent-secondary' : ''
                      }`}
                    >
                      {option.description}
                    </p>
                  </div>
                  {isActive && (
                    <svg
                      className="ml-auto h-4 w-4 text-primary-600 dark:text-primary-200"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 5.29a1 1 0 010 1.415l-7.25 7.25a1 1 0 01-1.414 0l-3.25-3.25a1 1 0 111.414-1.414L8.75 11.83l6.543-6.542a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
