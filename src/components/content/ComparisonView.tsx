import { useState, useMemo } from 'react'
import { diffWords } from 'diff'
import type { Change } from 'diff'
import { useScrollSync } from '@/hooks/useScrollSync'
import { COMPARISON_PANEL_MAX_HEIGHT } from '@/constants/layout'

export interface ComparisonViewProps {
  /**
   * Original text before processing
   */
  originalText: string

  /**
   * Simplified text after processing
   */
  simplifiedText: string
}

/**
 * Display component for side-by-side comparison of original and simplified text
 * Features synchronized scrolling, statistics, and responsive mobile layout
 */
export const ComparisonView = ({
  originalText,
  simplifiedText,
}: ComparisonViewProps) => {
  const [showDiff, setShowDiff] = useState(false)
  const { leftRef, rightRef } = useScrollSync({ enabled: true, disableOnMobile: true })

  // Calculate statistics with proper empty string handling
  const originalWordCount = useMemo(() => {
    const trimmed = originalText.trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
  }, [originalText])

  const simplifiedWordCount = useMemo(() => {
    const trimmed = simplifiedText.trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
  }, [simplifiedText])

  const wordReduction = originalWordCount - simplifiedWordCount
  const reductionPercentage =
    originalWordCount > 0
      ? Math.round((wordReduction / originalWordCount) * 100)
      : 0

  const originalCharCount = originalText.length
  const simplifiedCharCount = simplifiedText.length

  // Calculate diff using proper LCS algorithm
  const diffResults = useMemo(() => {
    const changes = diffWords(originalText, simplifiedText)
    const added = changes.filter((c) => c.added).reduce((sum, c) => sum + (c.value.split(/\s+/).length - 1), 0)
    const removed = changes.filter((c) => c.removed).reduce((sum, c) => sum + (c.value.split(/\s+/).length - 1), 0)
    const changed = added + removed
    return { changes, added, removed, changed }
  }, [originalText, simplifiedText])

  // Copy to clipboard handlers
  const copyOriginal = () => {
    navigator.clipboard.writeText(originalText)
  }

  const copySimplified = () => {
    navigator.clipboard.writeText(simplifiedText)
  }

  // Render highlighted text with proper diff algorithm
  const renderHighlightedText = useMemo(() => {
    if (!showDiff) {
      return {
        original: <span className="whitespace-pre-wrap">{originalText}</span>,
        simplified: <span className="whitespace-pre-wrap">{simplifiedText}</span>,
      }
    }

    const originalParts: React.ReactElement[] = []
    const simplifiedParts: React.ReactElement[] = []

    diffResults.changes.forEach((change: Change, idx: number) => {
      const key = `${idx}-${change.value.substring(0, 10)}`

      if (change.removed) {
        // Show in original with red background and strikethrough pattern
        originalParts.push(
          <span
            key={key}
            className="bg-red-100 text-red-900 border-b-2 border-red-300"
            title="Removed in simplified version"
          >
            {change.value}
          </span>
        )
      } else if (change.added) {
        // Show in simplified with green background and underline
        simplifiedParts.push(
          <span
            key={key}
            className="bg-green-100 text-green-900 border-b-2 border-green-300"
            title="Added in simplified version"
          >
            {change.value}
          </span>
        )
      } else {
        // Unchanged text appears in both
        originalParts.push(
          <span key={key} className="text-neutral-900">
            {change.value}
          </span>
        )
        simplifiedParts.push(
          <span key={key} className="text-neutral-900">
            {change.value}
          </span>
        )
      }
    })

    return {
      original: <span className="whitespace-pre-wrap">{originalParts}</span>,
      simplified: <span className="whitespace-pre-wrap">{simplifiedParts}</span>,
    }
  }, [showDiff, diffResults, originalText, simplifiedText])

  return (
    <div className="grid gap-6" role="region" aria-label="Text comparison view">
      {/* Header with statistics */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1">
          <h2 className="font-display text-2xl font-semibold text-neutral-900">
            Comparison View
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Side-by-side comparison with synchronized scrolling
          </p>
        </div>

        {/* Statistics */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2">
            <span className="font-semibold text-neutral-900">
              {reductionPercentage}%
            </span>
            <span className="ml-1 text-neutral-600">reduction</span>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2">
            <span className="font-semibold text-neutral-900">
              {originalWordCount.toLocaleString()} → {simplifiedWordCount.toLocaleString()}
            </span>
            <span className="ml-1 text-neutral-600">words</span>
          </div>
          {showDiff && diffResults.changed > 0 && (
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2">
              <span className="font-semibold text-neutral-900">
                {diffResults.changed.toLocaleString()}
              </span>
              <span className="ml-1 text-neutral-600">changed</span>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setShowDiff(!showDiff)}
          aria-pressed={showDiff}
          aria-label={showDiff ? 'Hide differences' : 'Show differences'}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            showDiff
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'border border-neutral-300 text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50'
          }`}
        >
          {showDiff ? 'Hide' : 'Show'} Differences
        </button>

        {showDiff && (
          <div className="flex items-center gap-3 text-xs text-neutral-600 border border-neutral-200 rounded-lg px-3 py-2 bg-neutral-50">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 bg-red-100 border-b-2 border-red-300 rounded" />
              <span>Removed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 bg-green-100 border-b-2 border-green-300 rounded" />
              <span>Added</span>
            </div>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2 text-xs text-neutral-500">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
          <span>Scrolling synced on desktop</span>
        </div>
      </div>

      {/* Comparison panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Original text panel */}
        <div className="flex flex-col gap-3" role="region" aria-label="Original text">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-neutral-900">Original</h3>
            <button
              type="button"
              onClick={copyOriginal}
              aria-label="Copy original text"
              className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
            >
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
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy
            </button>
          </div>
          <div
            ref={leftRef}
            className="overflow-y-auto rounded-xl border border-neutral-300 bg-neutral-50 p-4 transition-all"
            style={{ maxHeight: `${COMPARISON_PANEL_MAX_HEIGHT}px` }}
          >
            <div className="font-sans text-sm leading-relaxed text-neutral-900">
              {renderHighlightedText.original}
            </div>
          </div>
          <div className="text-xs text-neutral-500">
            {originalCharCount.toLocaleString()} characters
          </div>
        </div>

        {/* Simplified text panel */}
        <div className="flex flex-col gap-3" role="region" aria-label="Simplified text">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-neutral-900">Simplified</h3>
            <button
              type="button"
              onClick={copySimplified}
              aria-label="Copy simplified text"
              className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
            >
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
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy
            </button>
          </div>
          <div
            ref={rightRef}
            className="overflow-y-auto rounded-xl border border-primary-300 bg-primary-50/30 p-4 transition-all"
            style={{ maxHeight: `${COMPARISON_PANEL_MAX_HEIGHT}px` }}
          >
            <div className="font-sans text-sm leading-relaxed text-neutral-900">
              {renderHighlightedText.simplified}
            </div>
          </div>
          <div className="text-xs text-neutral-500">
            {simplifiedCharCount.toLocaleString()} characters
          </div>
        </div>
      </div>

      {/* Mobile divider (hidden on desktop) */}
      <div className="flex items-center gap-3 lg:hidden">
        <div className="h-px flex-1 bg-neutral-200" />
        <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Stacked View
        </span>
        <div className="h-px flex-1 bg-neutral-200" />
      </div>
    </div>
  )
}
