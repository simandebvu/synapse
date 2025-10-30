import { useState, useEffect, useCallback, useMemo } from 'react'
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

  /**
   * Callback when edit original is clicked (iterative refinement)
   */
  onEditOriginal?: () => void

  /**
   * Original text for comparison view
   */
  originalText?: string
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
  onEditOriginal,
  originalText,
}: FormattedOutputProps) => {
  // Expand all formats by default - user selected them to see them!
  const [expandedFormats, setExpandedFormats] = useState<Set<FormatType>>(
    new Set(formats)
  )

  // Original text visibility state
  const [showOriginal, setShowOriginal] = useState(true)

  useEffect(() => {
    if (Object.keys(results).length > 0 && expandedFormats.size === 0) {
      setExpandedFormats(new Set(formats))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results])

  const toggleFormat = useCallback((format: FormatType) => {
    setExpandedFormats((prev) => {
      const next = new Set(prev)
      if (next.has(format)) {
        next.delete(format)
      } else {
        next.add(format)
      }
      return next
    })
  }, [])

  const handleCopy = useCallback(
    (format: FormatType) => {
      const content = results[format]
      if (content) {
        onCopy?.(format, content)
      }
    },
    [results, onCopy]
  )

  const expandAll = useCallback(() => {
    setExpandedFormats(new Set(formats))
  }, [formats])

  const collapseAll = useCallback(() => {
    setExpandedFormats(new Set())
  }, [])

  const copyAll = useCallback(async () => {
    if (formats.length === 0) {
      return
    }

    const allContent = formats
      .map((format) => {
        const label = getFormatLabels([format])
        return `### ${label}\n\n${results[format] ?? ''}\n`
      })
      .join('\n---\n\n')

    await navigator.clipboard.writeText(allContent)
  }, [formats, results])

  const toggleHandlers = useMemo(
    () =>
      new Map<FormatType, () => void>(
        formats.map((format) => [format, () => toggleFormat(format)])
      ),
    [formats, toggleFormat]
  )

  const copyHandlers = useMemo(
    () =>
      new Map<FormatType, () => void>(
        formats.map((format) => [format, () => handleCopy(format)])
      ),
    [formats, handleCopy]
  )

  const allExpanded = expandedFormats.size === formats.length
  const allCollapsed = expandedFormats.size === 0

  const progress = useMemo(() => {
    const total = formats.length
    let completed = 0
    let active: FormatType | undefined

    for (const format of formats) {
      const status = isLoading?.get(format)
      const hasResult = Boolean(results[format])

      const isComplete =
        status === false ||
        (status === undefined && !isLoading && hasResult) ||
        (status === undefined && hasResult)

      if (isComplete) {
        completed += 1
        continue
      }

      if (!active) {
        if (status === true) {
          active = format
        } else if (!hasResult) {
          active = format
        }
      }
    }

    const hasLoadingInfo = Boolean(isLoading && isLoading.size > 0)
    const isInProgress = hasLoadingInfo && completed < total
    const partialStep = isInProgress && active ? 0.5 : 0
    const percent = total > 0 ? ((completed + partialStep) / total) * 100 : 0
    const currentPosition = isInProgress
      ? Math.min(completed + 1, total)
      : total

    return {
      total,
      completed,
      active: isInProgress ? active : undefined,
      isInProgress,
      currentPosition,
      percent,
    }
  }, [formats, isLoading, results])

  const formatCountLabel = useMemo(() => {
    const suffix = progress.total !== 1 ? 's' : ''
    if (progress.isInProgress) {
      return `Currently processing format ${progress.currentPosition} of ${progress.total}`
    }
    return `${progress.total} format${suffix} generated`
  }, [progress])

  return (
    <div className="grid gap-6">
      {/* Progress indicator when streaming */}
      {progress.isInProgress && (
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
                Generating Formats (Format {progress.currentPosition} of {progress.total})
              </p>
              <p className="mt-1 text-sm text-blue-800 dark:text-blue-200/80">
                {progress.active && `Currently processing: ${getFormatLabels([progress.active])}`}
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-blue-500/30">
                <div
                  className="h-full bg-blue-600 transition-all duration-500 dark:bg-blue-400"
                  style={{ width: `${progress.percent}%` }}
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
            {progress.isInProgress ? 'Generating Formats...' : 'Formatted Results'}
          </h3>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{formatCountLabel}</p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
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

          {onEditOriginal && (
            <button
              type="button"
              onClick={onEditOriginal}
              className="rounded-lg border border-synapse-600 bg-white px-3 py-2 text-sm font-semibold text-synapse-600 transition hover:bg-synapse-50 dark:border-synapse-500 dark:bg-neutral-900 dark:text-synapse-200 dark:hover:bg-synapse-500/10"
              aria-label="Edit original text and reprocess"
            >
              <span className="flex items-center gap-1.5">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                <span>Edit & Reprocess</span>
              </span>
            </button>
          )}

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

      {/* Original text reference card (optional, collapsible) */}
      {originalText && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-500/30 dark:bg-blue-500/10">
          <button
            type="button"
            onClick={() => setShowOriginal(!showOriginal)}
            className="flex w-full items-center justify-between p-4 text-left transition hover:bg-blue-100/50 dark:hover:bg-blue-500/15"
            aria-expanded={showOriginal}
          >
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 text-blue-600 dark:text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div>
                <h4 className="font-semibold text-blue-900 dark:text-blue-100">Original Text</h4>
                <p className="text-xs text-blue-700 dark:text-blue-200/80">
                  {originalText.split(/\s+/).length} words · Click to {showOriginal ? 'hide' : 'show'}
                </p>
              </div>
            </div>
            <svg
              className={`h-5 w-5 text-blue-600 transition-transform dark:text-blue-300 ${showOriginal ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showOriginal && (
            <div className="border-t border-blue-200 p-4 dark:border-blue-500/30">
              <div className="max-h-64 overflow-y-auto rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-500/30 dark:bg-neutral-900">
                <pre className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {originalText}
                </pre>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(originalText)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/40 dark:text-blue-200 dark:hover:bg-blue-500/20"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy original
                </button>
                <p className="text-xs text-blue-600 dark:text-blue-300">
                  {originalText.length.toLocaleString()} characters
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Format sections */}
      <div className="grid gap-4">
        {formats.map((format) => {
          const onToggle = toggleHandlers.get(format) ?? (() => toggleFormat(format))
          const onCopyFormat = copyHandlers.get(format) ?? (() => handleCopy(format))
          const content = results[format] ?? ''
          const isFormatLoading = isLoading?.get(format) ?? false
          const isFormatExpanded = expandedFormats.has(format)

          console.log(`[FormattedOutput RENDER FormatSection] format: ${format}, content length: ${content.length}, isLoading: ${isFormatLoading}, isExpanded: ${isFormatExpanded}`)

          return (
            <FormatSection
              key={format}
              format={format}
              content={content}
              isLoading={isFormatLoading}
              isExpanded={isFormatExpanded}
              onToggle={onToggle}
              onCopy={onCopyFormat}
            />
          )
        })}
      </div>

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
                d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z"
              />
            </svg>
            <div>
              <p className="font-semibold text-primary-900 dark:text-primary-100">Tip: Compare outputs</p>
              <p className="mt-1 text-sm text-primary-800 dark:text-primary-100/80">
                The original text is always available above for reference. Expand or collapse formats as needed. Use "Edit & Reprocess" to refine and try again.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
