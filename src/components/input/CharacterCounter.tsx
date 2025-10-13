import type { TextStats } from '@/lib/utils/textValidation'
import { MAX_WORD_COUNT, MAX_CHARACTER_COUNT } from '@/lib/utils/textValidation'

interface CharacterCounterProps {
  stats: TextStats
  showWarning?: boolean
}

export const CharacterCounter = ({ stats, showWarning = false }: CharacterCounterProps) => {
  const wordPercentage = (stats.words / MAX_WORD_COUNT) * 100
  const charPercentage = (stats.characters / MAX_CHARACTER_COUNT) * 100

  // Determine color based on usage percentage
  const getColorClasses = (percentage: number, isOverLimit: boolean) => {
    if (isOverLimit) {
      return 'text-red-600 font-semibold'
    }
    if (percentage >= 90) {
      return 'text-orange-600 font-semibold'
    }
    if (percentage >= 75) {
      return 'text-yellow-700'
    }
    return 'text-neutral-600'
  }

  const wordOverLimit = stats.words > MAX_WORD_COUNT
  const charOverLimit = stats.characters > MAX_CHARACTER_COUNT

  const wordColorClass = getColorClasses(wordPercentage, wordOverLimit)
  const charColorClass = getColorClasses(charPercentage, charOverLimit)

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      {/* Word count */}
      <div className="flex items-center gap-2">
        <span className="text-neutral-500">Words:</span>
        <span className={wordColorClass} aria-live="polite">
          {stats.words.toLocaleString()}
          <span className="text-neutral-400"> / {MAX_WORD_COUNT.toLocaleString()}</span>
        </span>
      </div>

      {/* Separator */}
      <span className="text-neutral-300" aria-hidden="true">
        •
      </span>

      {/* Character count */}
      <div className="flex items-center gap-2">
        <span className="text-neutral-500">Characters:</span>
        <span className={charColorClass} aria-live="polite">
          {stats.characters.toLocaleString()}
        </span>
      </div>

      {/* Separator */}
      <span className="text-neutral-300" aria-hidden="true">
        •
      </span>

      {/* Line count */}
      <div className="flex items-center gap-2">
        <span className="text-neutral-500">Lines:</span>
        <span className="text-neutral-600">{stats.lines.toLocaleString()}</span>
      </div>

      {/* Warning indicator */}
      {showWarning && (wordPercentage >= 90 || charPercentage >= 90) && (
        <>
          <span className="text-neutral-300" aria-hidden="true">
            •
          </span>
          <span className="flex items-center gap-1.5 text-orange-600" role="alert">
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span className="font-medium">Approaching limit</span>
          </span>
        </>
      )}

      {/* Over limit indicator */}
      {(wordOverLimit || charOverLimit) && (
        <>
          <span className="text-neutral-300" aria-hidden="true">
            •
          </span>
          <span className="flex items-center gap-1.5 text-red-600" role="alert">
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="font-semibold">Exceeds limit</span>
          </span>
        </>
      )}
    </div>
  )
}
