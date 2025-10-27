import { useState, useEffect } from 'react'
import type { FormatType } from '@/lib/chrome-ai/types'
import { FormatSection } from './FormatSection'
import { getFormatLabels } from '@/constants/formats'

export interface FormattedOutputProps {
  /**
   * Formatted results by format type (can be partial during streaming)
   */
  results: Partial<Record<FormatType, string>>

  /**
   * List of formats being displayed
   */
  formats: FormatType[]

  /**
   * Loading state per format (for streaming)
   */
  isLoading?: Map<FormatType, boolean>

  /**
   * Callback when copy is clicked for a format
   */
  onCopy?: (format: FormatType, content: string) => void

  /**
   * Callback when clear all is clicked
   */
  onClear?: () => void
}

/**
 * Display formatted content with collapsible sections per format
 */
export const FormattedOutput = ({
  results,
  formats,
  isLoading,
  onCopy,
  onClear,
}: FormattedOutputProps) => {
  // Track expanded state for each format
  const [expandedFormats, setExpandedFormats] = useState<Set<FormatType>>(
    new Set(formats.slice(0, 1)) // Expand first format by default
  )

  // Expand all formats when results first load
  useEffect(() => {
    if (Object.keys(results).length > 0 && expandedFormats.size === 0) {
      setExpandedFormats(new Set(formats))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results])

  const toggleFormat = (format: FormatType) => {
    setExpandedFormats((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(format)) {
        newSet.delete(format)
      } else {
        newSet.add(format)
      }
      return newSet
    })
  }

  const handleCopy = (format: FormatType) => {
    const content = results[format]
    if (content) {
      onCopy?.(format, content)
    }
  }

  const expandAll = () => {
    setExpandedFormats(new Set(formats))
  }

  const collapseAll = () => {
    setExpandedFormats(new Set())
  }

  const copyAll = async () => {
    const allContent = formats.map((format) => {
      const config = getFormatLabels([format])
      return `### ${config}\n\n${results[format]}\n`
    }).join('\n---\n\n')

    await navigator.clipboard.writeText(allContent)
  }

  const allExpanded = expandedFormats.size === formats.length
  const allCollapsed = expandedFormats.size === 0

  // Calculate progress
  const completedCount = formats.filter((f) => !isLoading?.get(f)).length
  const currentlyProcessing = formats.find((f) => isLoading?.get(f))
  const isAnyLoading = formats.some((f) => isLoading?.get(f))

  return (
    <div className="grid gap-6">
      {/* Progress indicator when streaming */}
      {isAnyLoading && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/40 dark:bg-blue-500/10">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 animate-spin text-blue-600 dark:text-blue-300"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <div className="flex-1">
              <p className="font-semibold text-blue-900 dark:text-blue-200">
                Generating Formats ({completedCount}/{formats.length})
              </p>
              <p className="mt-1 text-sm text-blue-800 dark:text-blue-200/80">
                {currentlyProcessing && `Currently processing: ${getFormatLabels([currentlyProcessing])}`}
              </p>
              {/* Progress bar */}
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-blue-500/30">
                <div
                  className="h-full bg-blue-600 transition-all duration-500 dark:bg-blue-400"
                  style={{
                    width: `${(completedCount / formats.length) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header with actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            {isAnyLoading ? 'Generating Formats...' : 'Formatted Results'}
          </h3>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {isAnyLoading
              ? `${completedCount} of ${formats.length} format${formats.length !== 1 ? 's' : ''} complete`
              : `${formats.length} format${formats.length !== 1 ? 's' : ''} generated`}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {/* Expand/Collapse all */}
          {!allExpanded && (
            <button
              type="button"
              onClick={expandAll}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
              aria-label="Expand all sections"
            >
              <span className="flex items-center gap-1.5">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                  />
                </svg>
                <span>Expand all</span>
              </span>
            </button>
          )}

          {!allCollapsed && (
            <button
              type="button"
              onClick={collapseAll}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
              aria-label="Collapse all sections"
            >
              <span className="flex items-center gap-1.5">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                  />
                </svg>
                <span>Collapse all</span>
              </span>
            </button>
          )}

          {/* Copy all */}
          <button
            type="button"
            onClick={copyAll}
            className="rounded-lg border border-primary-600 bg-white px-3 py-2 text-sm font-semibold text-primary-600 transition hover:bg-primary-50 dark:border-primary-500 dark:bg-neutral-900 dark:text-primary-200 dark:hover:bg-primary-500/10"
            aria-label="Copy all formats"
          >
            <span className="flex items-center gap-1.5">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <span>Copy all</span>
            </span>
          </button>

          {/* Clear */}
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-red-500 dark:hover:bg-red-500/20 dark:hover:text-red-200"
              aria-label="Clear all results"
            >
              <span className="flex items-center gap-1.5">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span>Clear</span>
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Format sections */}
      <div className="grid gap-4">
        {formats.map((format) => (
          <FormatSection
            key={format}
            format={format}
            content={results[format] || ''}
            isLoading={isLoading?.get(format) ?? false}
            isExpanded={expandedFormats.has(format)}
            onToggle={() => toggleFormat(format)}
            onCopy={() => handleCopy(format)}
          />
        ))}
      </div>

      {/* Info banner */}
      {formats.length > 1 && (
        <div className="rounded-xl border border-primary-200 bg-primary-50 p-4 dark:border-primary-400/40 dark:bg-primary-500/10">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary-600 dark:text-primary-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-medium text-primary-900 dark:text-primary-100">Multiple formats generated</p>
              <p className="mt-1 text-sm text-primary-800 dark:text-primary-100/80">
                Each format presents the same content in a different structure. Choose the one that
                works best for your needs, or use "Copy all" to get everything.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
