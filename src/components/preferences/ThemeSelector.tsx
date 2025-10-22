import type { ReactElement } from 'react'

type Theme = 'light' | 'dark' | 'system'

interface ThemeSelectorProps {
  currentTheme: Theme
  onThemeChange: (theme: Theme) => void
}

interface ThemeOption {
  value: Theme
  label: string
  description: string
  icon: ReactElement
}

const themes: ThemeOption[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Always use light mode',
    icon: (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Always use dark mode',
    icon: (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
        />
      </svg>
    ),
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match system preference',
    icon: (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    ),
  },
]

export const ThemeSelector = ({
  currentTheme,
  onThemeChange,
}: ThemeSelectorProps): ReactElement => {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {themes.map((themeOption) => {
        const isSelected = currentTheme === themeOption.value
        return (
          <button
            key={themeOption.value}
            type="button"
            onClick={() => onThemeChange(themeOption.value)}
            className={`flex flex-col items-start rounded-2xl border px-5 py-4 text-left transition ${
              isSelected
                ? 'border-primary-600 shadow-[0_0_0_4px_rgba(59,130,246,0.15)]'
                : 'border-neutral-200 hover:border-neutral-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  isSelected ? 'bg-primary-100 text-primary-700' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {themeOption.icon}
              </div>
              <span className="text-base font-semibold text-neutral-900">
                {themeOption.label}
              </span>
            </div>
            <p className="mt-3 text-sm text-neutral-600">{themeOption.description}</p>
          </button>
        )
      })}
    </div>
  )
}
