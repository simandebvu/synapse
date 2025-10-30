import { memo, useCallback, useMemo, useState } from 'react'
import type { FormatType } from '@/lib/chrome-ai/types'
import { getFormatConfig } from '@/constants/formats'

export interface FormatSectionProps {
  /**
   * Format type for this section
   */
  format: FormatType

  /**
   * Formatted content to display
   */
  content: string

  /**
   * Whether content is currently loading/streaming
   */
  isLoading?: boolean

  /**
   * Whether section is expanded
   */
  isExpanded: boolean

  /**
   * Callback when toggle button is clicked
   */
  onToggle: () => void

  /**
   * Callback when copy button is clicked
   */
  onCopy: () => void
}

const ICON_PATHS: Record<string, string> = {
  'list-bullet': 'M4 6h16M4 12h16M4 18h16',
  'document-text':
    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  'numbered-list': 'M12 6h9m-9 6h9m-9 6h9M4 8V4m0 0H3m1 0h1m-1 8v2m0-2h1m-1 0H3m1 8v2m0-2h1m-1 0H3',
  'question-mark-circle':
    'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  'document-duplicate':
    'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
}

const getIconPath = (iconName: string) => ICON_PATHS[iconName] || ICON_PATHS['document-text']

/**
 * Individual format section with collapsible content
 */
const FormatSectionComponent = ({
  format,
  content,
  isLoading = false,
  isExpanded,
  onToggle,
  onCopy,
}: FormatSectionProps) => {
  console.log(`[FormatSection ${format}] RENDER - content length: ${content?.length || 0}, isLoading: ${isLoading}, isExpanded: ${isExpanded}`)

  const [copySuccess, setCopySuccess] = useState(false)
  const formatConfig = useMemo(() => getFormatConfig(format), [format])

  console.log(`[FormatSection ${format}] formatConfig:`, formatConfig ? 'found' : 'NOT FOUND')

  const handleCopy = useCallback(async () => {
    onCopy()
    await navigator.clipboard.writeText(content)
    setCopySuccess(true)
    setTimeout(() => setCopySuccess(false), 2000)
  }, [content, onCopy])

  if (!formatConfig) {
    return null
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-shadow hover:shadow-md dark:border-neutral-700 dark:bg-neutral-900/60">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-200 p-4 dark:border-neutral-700">
        <button
          type="button"
          onClick={onToggle}
          className="flex flex-1 items-center gap-3 text-left"
          aria-expanded={isExpanded}
        >
          {/* Format icon */}
          <div className="rounded-lg bg-primary-100 p-2 dark:bg-primary-500/15">
            <svg
              className="h-5 w-5 text-primary-600 dark:text-primary-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={getIconPath(formatConfig.icon)}
              />
            </svg>
          </div>

          {/* Format label and description */}
          <div className="flex-1">
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">{formatConfig.label}</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{formatConfig.description}</p>
          </div>

          {/* Loading indicator, waiting indicator, or chevron */}
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-primary-600 dark:text-primary-300">
              <svg
                className="h-5 w-5 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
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
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="font-medium">Processing...</span>
            </div>
          ) : !content ? (
            <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="font-medium">Waiting...</span>
            </div>
          ) : (
            <svg
              className={`h-5 w-5 text-neutral-400 transition-transform dark:text-neutral-500 ${
                isExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          )}
        </button>

        {/* Copy button */}
        {content && !isLoading && (
          <button
            type="button"
            onClick={handleCopy}
            className="ml-2 rounded-lg border border-neutral-300 p-2 text-neutral-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-primary-400 dark:hover:bg-primary-500/10 dark:hover:text-primary-200"
            aria-label={`Copy ${formatConfig.label} content`}
            title={`Copy ${formatConfig.label} content`}
          >
            {copySuccess ? (
              <svg
                className="h-5 w-5 text-green-600 dark:text-green-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4">
          {isLoading && !content ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <svg
                  className="mx-auto h-10 w-10 animate-spin text-primary-600 dark:text-primary-300"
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
                <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
                  Generating {formatConfig.label.toLowerCase()}...
                </p>
              </div>
            </div>
          ) : content ? (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 shadow-inner dark:border-neutral-700 dark:bg-neutral-900">
              <div className="max-h-80 overflow-y-auto pr-1 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 hover:[&::-webkit-scrollbar-thumb]:bg-neutral-400 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-600 dark:hover:[&::-webkit-scrollbar-thumb]:bg-neutral-500">
                <div className="prose prose-sm max-w-none prose-headings:font-display prose-headings:text-neutral-900 prose-p:text-neutral-700 prose-li:text-neutral-700 dark:prose-headings:text-neutral-100 dark:prose-p:text-neutral-300 dark:prose-li:text-neutral-300">
                  <div className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-neutral-900 dark:text-neutral-100">
                    {content}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 text-sm text-neutral-500 dark:text-neutral-400">
              No content available
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const areFormatSectionPropsEqual = (
  prev: FormatSectionProps,
  next: FormatSectionProps
): boolean => {
  return (
    prev.format === next.format &&
    prev.content === next.content &&
    prev.isLoading === next.isLoading &&
    prev.isExpanded === next.isExpanded &&
    prev.onToggle === next.onToggle &&
    prev.onCopy === next.onCopy
  )
}

export const FormatSection = memo(FormatSectionComponent, areFormatSectionPropsEqual)
FormatSection.displayName = 'FormatSection'
