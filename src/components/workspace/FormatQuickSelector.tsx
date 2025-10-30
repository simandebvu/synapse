import { useId, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react'
import { InlineHelp } from '@/components/common/InlineHelp'
import type { FormatType } from '@/lib/chrome-ai/types'
import { FORMAT_OPTIONS, FORMAT_PRESETS, getFormatLabels } from '@/constants/formats'

interface PreviewTooltipProps {
  preview: string
  label: string
}

const PreviewTooltip = ({ preview, label }: PreviewTooltipProps) => {
  const [show, setShow] = useState(false)

  const handleOpen = () => setShow(true)
  const handleClose = () => setShow(false)
  const handleToggle = (event?: ReactMouseEvent | ReactKeyboardEvent) => {
    if (event) {
      event.stopPropagation()
      event.preventDefault()
    }
    setShow((prev) => !prev)
  }

  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        onClick={handleToggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            handleToggle(event)
          }
        }}
        className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-500 transition hover:border-neutral-400 hover:text-neutral-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:text-neutral-300"
        aria-label={`Preview ${label} format`}
        aria-pressed={show}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
      </div>
      {show && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-lg border border-neutral-200 bg-white p-4 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Preview: {label}
            </p>
          </div>
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800">
            <pre className="whitespace-pre-wrap text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {preview}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}

interface FormatQuickSelectorProps {
  selectedFormats: FormatType[]
  onChangeFormats: (formats: FormatType[]) => void
  className?: string
}

/**
 * Quick format selector for the workspace - compact version for easy access
 */
export const FormatQuickSelector = ({
  selectedFormats,
  onChangeFormats,
  className,
}: FormatQuickSelectorProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const panelId = useId()

  const handleFormatToggle = (type: FormatType) => {
    const isSelected = selectedFormats.includes(type)

    // If toggling summary
    if (type === 'summary') {
      if (isSelected) {
        // Deselecting summary - default to bullets
        onChangeFormats(['bullets'])
      } else {
        // Selecting summary - replace all other formats
        onChangeFormats(['summary'])
      }
    } else {
      // Toggling a non-summary format
      if (isSelected) {
        // Deselecting this format - prevent empty selection
        const newFormats = selectedFormats.filter((f) => f !== type)
        if (newFormats.length > 0) {
          onChangeFormats(newFormats)
        }
      } else {
        // Selecting this format - remove summary if present
        const newFormats = selectedFormats.filter((f) => f !== 'summary')
        onChangeFormats([...newFormats, type])
      }
    }
  }

  const handlePresetClick = (formats: FormatType[]) => {
    onChangeFormats(formats)
    setIsExpanded(false)
  }

  return (
    <div className={className}>
      <div className="flex items-start gap-2">
        {/* Compact selector button */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex flex-1 items-center justify-between rounded-lg border border-neutral-300 bg-white px-4 py-3 text-left transition hover:border-neutral-400 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800 hc-surface"
          aria-haspopup="true"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? panelId : undefined}
        >
          <div className="flex items-center gap-3">
            <svg
              className="h-5 w-5 text-neutral-600 dark:text-neutral-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 10h16M4 14h16M4 18h16"
              />
            </svg>
            <div>
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">Output Formats</p>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                {getFormatLabels(selectedFormats)}
              </p>
            </div>
          </div>
          <svg
            className={`h-5 w-5 text-neutral-400 transition-transform dark:text-neutral-500 ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <InlineHelp label="How do output formats behave?" align="left">
          Choose one or more structures for the rewritten result. Selecting Summary switches to a
          single-format run; other formats can stream simultaneously. Presets apply curated
          combinations for common audiences.
        </InlineHelp>
      </div>

      {/* Expanded options */}
      {isExpanded && (
        <div
          id={panelId}
          className="mt-2 rounded-lg border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 hc-surface"
          role="group"
          aria-label="Output format options"
        >
          {/* Quick presets */}
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Quick Presets
            </p>
            <div className="grid gap-2">
              {FORMAT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.formats)}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left transition hover:border-synapse-300 hover:bg-synapse-50 focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-synapse-500/40 dark:hover:bg-neutral-800 hc-surface"
                  aria-pressed={JSON.stringify(selectedFormats) === JSON.stringify(preset.formats)}
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{preset.label}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">{preset.description}</p>
                  </div>
                  {JSON.stringify(selectedFormats) === JSON.stringify(preset.formats) && (
                    <svg
                      className="h-5 w-5 text-synapse-600 dark:text-synapse-300 hc-icon-accent"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200 dark:border-neutral-700" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">or customize</span>
            </div>
          </div>

          {/* Individual format toggles */}
          <div className="space-y-2">
            {Object.values(FORMAT_OPTIONS).map((config) => {
              const isSelected = selectedFormats.includes(config.type)
              const isDisabled =
                config.type !== 'summary' &&
                selectedFormats.includes('summary') &&
                !isSelected

              return (
                <button
                  key={config.type}
                  type="button"
                  onClick={() => handleFormatToggle(config.type)}
                  disabled={isDisabled}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition hc-surface ${
                    isSelected
                      ? 'border-synapse-300 bg-synapse-50 dark:border-synapse-500/40 dark:bg-synapse-500/10 hc-surface--active'
                      : isDisabled
                        ? 'cursor-not-allowed border-neutral-100 bg-neutral-50 opacity-50 dark:border-neutral-800 dark:bg-neutral-900'
                        : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-synapse-500/40 dark:hover:bg-neutral-800'
                  }`}
                  aria-pressed={isSelected}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded border-2 transition hc-chip ${
                        isSelected
                          ? 'border-synapse-600 bg-synapse-600 hc-chip--fill'
                          : 'border-neutral-300 bg-white dark:border-neutral-600 dark:bg-neutral-800'
                      }`}
                    >
                      {isSelected && (
                        <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 12 12">
                          <path d="M3.707 5.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4a1 1 0 00-1.414-1.414L5 6.586 3.707 5.293z" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-medium ${
                          isSelected ? 'text-synapse-900 dark:text-synapse-100' : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {config.label}
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">{config.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {config.preview && (
                      <PreviewTooltip preview={config.preview} label={config.label} />
                    )}
                    {!config.supportsCombination && (
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Solo only</span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Selected count */}
          <div className="mt-4 rounded-lg border border-synapse-200 bg-synapse-50 px-3 py-2 dark:border-synapse-500/40 dark:bg-synapse-500/10 hc-surface hc-surface--active">
            <p className="text-xs text-synapse-900 dark:text-synapse-100 hc-text-accent">
              <span className="font-semibold">{selectedFormats.length}</span> format
              {selectedFormats.length !== 1 ? 's' : ''} selected
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
