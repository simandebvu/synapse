import type { ReadingLevel, ReadingLevelConfig } from '@/lib/chrome-ai'
import { getAllReadingLevels } from '@/lib/chrome-ai'

interface ReadingLevelSelectorProps {
  /**
   * Currently detected reading level for the input content.
   * Used for comparison badges in the selector UI.
   */
  currentLevel?: ReadingLevel
  /**
   * Active target reading level selected by the user.
   */
  targetLevel: ReadingLevel
  /**
   * Callback fired when the user selects a new target reading level.
   */
  onChangeLevel: (level: ReadingLevel) => void
  /**
   * Controls whether the side-by-side comparison view should be enabled.
   */
  showComparison: boolean
  /**
   * Callback fired when the comparison toggle is changed.
   */
  onToggleComparison: (enabled: boolean) => void
  /**
   * Optional override for reading level configurations. Defaults to presets.
   */
  levels?: ReadonlyArray<ReadingLevelConfig>
  className?: string
}

const formatTone = (tone: string) => {
  switch (tone) {
    case 'more-casual':
      return 'More casual'
    case 'more-formal':
      return 'More formal'
    default:
      return 'As-is'
  }
}

const formatLength = (length: string) => {
  switch (length) {
    case 'shorter':
      return 'Shorter'
    case 'longer':
      return 'Longer'
    default:
      return 'As-is'
  }
}

export const ReadingLevelSelector = ({
  currentLevel,
  targetLevel,
  onChangeLevel,
  showComparison,
  onToggleComparison,
  levels,
  className,
}: ReadingLevelSelectorProps) => {
  const readingLevels = levels ?? getAllReadingLevels()

  const currentLabel = readingLevels.find((level) => level.level === currentLevel)?.label
  const targetLabel = readingLevels.find((level) => level.level === targetLevel)?.label

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Current
            </span>
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-700">
              {currentLabel ?? 'Unknown'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Target
            </span>
            <span className="rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-700">
              {targetLabel ?? 'Select level'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-neutral-600">
            <span className="font-medium text-neutral-800">Side-by-side comparison</span>
            <span className="ml-2 text-neutral-500">Original vs simplified output</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showComparison}
            onClick={() => onToggleComparison(!showComparison)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border border-transparent bg-neutral-200 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${
              showComparison ? 'bg-primary-600' : 'bg-neutral-200'
            }`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                showComparison ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {readingLevels.map((level) => {
          const isTarget = level.level === targetLevel
          const isCurrent = level.level === currentLevel
          return (
            <button
              key={level.level}
              type="button"
              onClick={() => onChangeLevel(level.level)}
              className={`flex h-full flex-col items-start rounded-2xl border px-5 py-4 text-left transition ${
                isTarget
                  ? 'border-primary-600 shadow-[0_0_0_4px_rgba(59,130,246,0.15)]'
                  : 'border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-neutral-900">{level.label}</span>
                {isTarget && (
                  <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700">
                    Target
                  </span>
                )}
                {isCurrent && (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-neutral-600">{level.description}</p>
              <dl className="mt-4 grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs text-neutral-500">
                <div className="flex flex-col">
                  <dt className="font-medium text-neutral-500">Tone</dt>
                  <dd className="text-neutral-700">{formatTone(level.tone)}</dd>
                </div>
                <div className="flex flex-col">
                  <dt className="font-medium text-neutral-500">Length</dt>
                  <dd className="text-neutral-700">{formatLength(level.length)}</dd>
                </div>
              </dl>
            </button>
          )
        })}
      </div>
    </div>
  )
}

