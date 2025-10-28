import type { ToneOption } from '@/lib/chrome-ai/types'
import { getToneOptionsList } from '@/constants/writingTools'

interface ToneSelectorProps {
  selectedTone: ToneOption | null
  onSelectTone: (tone: ToneOption) => void
  disabled?: boolean
  className?: string
}

/**
 * ToneSelector - Horizontal button group for selecting tone options
 * Displays 4 tone options: professional, casual, friendly, confident
 */
export const ToneSelector = ({
  selectedTone,
  onSelectTone,
  disabled = false,
  className = '',
}: ToneSelectorProps) => {
  const toneOptions = getToneOptionsList()

  return (
    <div className={className}>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-600">
        Select Tone
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {toneOptions.map((option) => {
          const isSelected = selectedTone === option.tone

          return (
            <button
              key={option.tone}
              type="button"
              onClick={() => !disabled && onSelectTone(option.tone)}
              disabled={disabled}
              className={`group relative flex flex-col items-start gap-2 rounded-lg border-2 p-4 text-left transition-all duration-200 ${
                isSelected
                  ? 'border-primary-500 bg-primary-50 shadow-md'
                  : 'border-neutral-200 bg-white hover:border-primary-300 hover:shadow-sm'
              } ${
                disabled
                  ? 'cursor-not-allowed opacity-50'
                  : 'cursor-pointer'
              } focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2`}
              aria-pressed={isSelected}
            >
              <div className="flex w-full items-center justify-between">
                <h4
                  className={`text-base font-semibold ${
                    isSelected ? 'text-primary-900' : 'text-neutral-900'
                  }`}
                >
                  {option.label}
                </h4>
                {isSelected && (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500">
                    <svg
                      className="h-3 w-3 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                )}
              </div>

              <p
                className={`text-sm ${
                  isSelected ? 'text-primary-700' : 'text-neutral-600'
                }`}
              >
                {option.description}
              </p>

              {/* Example text */}
              <div
                className={`mt-2 rounded-md p-2 text-xs italic ${
                  isSelected
                    ? 'bg-primary-100/50 text-primary-800'
                    : 'bg-neutral-50 text-neutral-600'
                }`}
              >
                "{option.example}"
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
