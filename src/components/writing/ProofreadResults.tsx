import type { ProofreadResult } from '@/lib/chrome-ai/types'

interface ProofreadResultsProps {
  result: ProofreadResult
  className?: string
}

/**
 * Type badge component for displaying error types
 */
const TypeBadge = ({ type }: { type: string }) => {
  const colorMap = {
    spelling: 'bg-red-100 text-red-800 border-red-200',
    grammar: 'bg-orange-100 text-orange-800 border-orange-200',
    punctuation: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    style: 'bg-blue-100 text-blue-800 border-blue-200',
  }

  const color = colorMap[type as keyof typeof colorMap] || 'bg-neutral-100 text-neutral-800 border-neutral-200'

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${color}`}
    >
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </span>
  )
}

/**
 * ProofreadResults - Display proofreading changes with accept/reject options
 * Shows a list of detected errors with explanations and suggested corrections
 */
export const ProofreadResults = ({
  result,
  className = '',
}: ProofreadResultsProps) => {
  const { changes, statistics, corrected, original } = result

  // Copy handlers
  const copyOriginal = () => {
    navigator.clipboard.writeText(original)
  }

  const copyCorrected = () => {
    navigator.clipboard.writeText(corrected)
  }

  return (
    <div className={className}>
      {/* Statistics Summary */}
      <div className="mb-6 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-600">
          Proofreading Summary
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-neutral-900">{statistics.errorsFound}</div>
            <div className="text-xs text-neutral-600">Errors Found</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-neutral-900">{statistics.wordsChanged}</div>
            <div className="text-xs text-neutral-600">Words Changed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-neutral-900">
              {statistics.suggestionsApplied}
            </div>
            <div className="text-xs text-neutral-600">Suggestions Applied</div>
          </div>
        </div>
      </div>

      {/* Changes List */}
      {changes.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
            Detected Issues ({changes.length})
          </h3>
          <div className="space-y-3">
            {changes.map((change, index) => (
              <div
                key={index}
                className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="mb-2 flex items-start justify-between">
                  <TypeBadge type={change.type} />
                  <span className="text-xs text-neutral-500">
                    Position {change.position.start}-{change.position.end}
                  </span>
                </div>

                <div className="mb-2 space-y-2">
                  <div>
                    <span className="text-xs font-medium text-neutral-600">Original:</span>
                    <div className="mt-1 rounded bg-red-50 px-3 py-2 text-sm text-red-900">
                      <span className="line-through">{change.original}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-neutral-600">Suggestion:</span>
                    <div className="mt-1 rounded bg-green-50 px-3 py-2 text-sm font-medium text-green-900">
                      {change.suggestion}
                    </div>
                  </div>
                </div>

                {change.explanation && (
                  <p className="text-sm text-neutral-700">
                    <span className="font-medium">Explanation:</span> {change.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border-2 border-dashed border-neutral-200 bg-neutral-50 p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <svg
              className="h-6 w-6 text-green-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h4 className="text-lg font-semibold text-neutral-900">No errors found!</h4>
          <p className="mt-1 text-sm text-neutral-600">Your text looks great.</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={copyOriginal}
          className="flex-1 rounded-lg border-2 border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2"
        >
          Copy Original
        </button>
        <button
          type="button"
          onClick={copyCorrected}
          className="flex-1 rounded-lg border-2 border-primary-500 bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          Copy Corrected
        </button>
      </div>
    </div>
  )
}
