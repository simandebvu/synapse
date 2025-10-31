import type { FormatConfig, FormatType } from '@/lib/chrome-ai/types'
import type { ReactElement } from 'react'

interface FormatPreviewCardProps {
  config: FormatConfig
  isSelected: boolean
  onToggle: (type: FormatType) => void
  disabled?: boolean
}

const iconPaths: Record<string, ReactElement> = {
  'list-bullet': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 6h16M4 12h16M4 18h16"
    />
  ),
  'document-text': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  ),
  'numbered-list': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"
    />
  ),
  'question-mark-circle': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  ),
  'document-duplicate': (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"
    />
  ),
}

export const FormatPreviewCard = ({
  config,
  isSelected,
  onToggle,
  disabled = false,
}: FormatPreviewCardProps) => {
  return (
    <button
      type="button"
      onClick={() => onToggle(config.type)}
      disabled={disabled}
      className={`flex h-full flex-col items-start rounded-2xl border px-5 py-4 text-left transition hc-surface ${
        isSelected
          ? 'border-primary-600 bg-primary-50 shadow-[0_0_0_4px_rgba(59,130,246,0.15)] hc-surface--active dark:border-primary-400 dark:bg-primary-900/30 dark:shadow-[0_0_0_4px_rgba(56,189,248,0.25)]'
          : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:border-neutral-500 dark:hover:bg-neutral-800/60'
      } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      aria-pressed={isSelected}
    >
      {/* Header with icon and checkbox */}
      <div className="flex w-full items-start justify-between">
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div
            className={`rounded-lg p-2 ${
              isSelected
                ? 'bg-primary-100 hc-chip hc-chip--fill dark:bg-primary-900/50'
                : 'bg-neutral-100 hc-chip dark:bg-neutral-800/70'
            }`}
          >
            <svg
              className={`h-5 w-5 ${
                isSelected
                  ? 'text-primary-600 hc-icon-accent dark:text-primary-200'
                  : 'text-neutral-600 dark:text-neutral-300'
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              {iconPaths[config.icon] || iconPaths['document-text']}
            </svg>
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{config.label}</h3>
            {isSelected && (
              <span className="text-xs font-medium text-primary-600 hc-text-accent dark:text-primary-200">
                Selected
              </span>
            )}
          </div>
        </div>
        {/* Checkbox indicator */}
        <div
          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 transition-colors hc-chip ${
            isSelected
              ? 'border-primary-600 bg-primary-600 hc-chip--fill'
              : 'border-neutral-300 bg-white'
          }`}
          aria-hidden="true"
        >
          {isSelected && (
            <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 12 12">
              <path d="M3.707 5.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4a1 1 0 00-1.414-1.414L5 6.586 3.707 5.293z" />
            </svg>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">{config.description}</p>

      {/* Preview */}
      <div className="mt-4 w-full rounded-lg border border-neutral-200 bg-white p-3 hc-surface-subtle dark:border-neutral-700 dark:bg-neutral-900/40">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 hc-text-accent dark:text-neutral-400">
          Preview
        </p>
        <pre className="whitespace-pre-wrap font-sans text-xs text-neutral-700 dark:text-neutral-200">
          {config.preview}
        </pre>
      </div>
    </button>
  )
}
