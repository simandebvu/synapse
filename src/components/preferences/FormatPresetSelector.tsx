import type { FormatPreset } from '@/lib/chrome-ai/types'
import type { ReactElement } from 'react'
import { FORMAT_PRESETS } from '@/constants/formats'

interface FormatPresetSelectorProps {
  selectedPresetId: string | null
  onSelectPreset: (preset: FormatPreset | null) => void
  disabled?: boolean
}

const presetIconPaths: Record<string, ReactElement> = {
  'academic-cap': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 14l9-5-9-5-9 5 9 5z M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"
    />
  ),
  'lightning-bolt': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 10V3L4 14h7v7l9-11h-7z"
    />
  ),
  collection: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
    />
  ),
  'light-bulb': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
    />
  ),
}

export const FormatPresetSelector = ({
  selectedPresetId,
  onSelectPreset,
  disabled = false,
}: FormatPresetSelectorProps) => {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Quick Presets</h3>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">Common format combinations</p>
        </div>
        {selectedPresetId && (
          <button
            type="button"
            onClick={() => onSelectPreset(null)}
            disabled={disabled}
            className="text-xs font-medium text-synapse-600 transition hover:text-synapse-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-synapse-300 dark:hover:text-synapse-200"
          >
            Clear preset
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {FORMAT_PRESETS.map((preset) => {
          const isSelected = selectedPresetId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              disabled={disabled}
              className={`rounded-xl border px-4 py-3 text-left transition hc-surface ${
                isSelected
                  ? 'border-synapse-500 bg-synapse-50 shadow-soft hc-surface--active dark:border-synapse-400 dark:bg-synapse-900/30'
                  : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:border-neutral-500 dark:hover:bg-neutral-800/60'
              } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
              aria-pressed={isSelected}
            >
              <div className="flex items-start gap-2">
                {/* Icon */}
                <div className="mt-0.5 flex-shrink-0">
                  <svg
                    className={`h-5 w-5 ${
                      isSelected
                        ? 'text-synapse-600 hc-icon-accent dark:text-synapse-200'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    {presetIconPaths[preset.icon] || presetIconPaths['collection']}
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{preset.label}</h4>
                    {isSelected && (
                      <span className="rounded-full bg-synapse-100 px-2 py-0.5 text-xs font-medium text-synapse-700 hc-chip hc-chip--fill dark:bg-synapse-900/50 dark:text-synapse-200">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{preset.description}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
