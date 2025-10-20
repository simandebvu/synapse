import type { FormatType } from '@/lib/chrome-ai/types'
import { FORMAT_OPTIONS } from '@/constants/formats'
import { loadPreferences } from '@/lib/storage/preferences'
import { useEffect, useState } from 'react'

interface FormatQuickSelectorProps {
  selectedFormats: FormatType[]
  onChangeFormats: (formats: FormatType[]) => void
  className?: string
  showLabel?: boolean
}

/**
 * Compact format selector for inline use in workspace
 * Displays selected formats as pills with a dropdown to change
 */
export const FormatQuickSelector = ({
  selectedFormats,
  onChangeFormats,
  className,
  showLabel = true,
}: FormatQuickSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false)

  // Load default formats from preferences if no formats selected
  useEffect(() => {
    if (selectedFormats.length === 0) {
      const prefs = loadPreferences()
      onChangeFormats(prefs.formatSelection || ['paragraphs'])
    }
  }, [selectedFormats.length, onChangeFormats])

  const handleToggleFormat = (format: FormatType) => {
    const isSelected = selectedFormats.includes(format)

    if (format === 'summary') {
      if (isSelected) {
        onChangeFormats(selectedFormats.filter((f) => f !== format))
      } else {
        onChangeFormats(['summary'])
      }
    } else {
      if (isSelected) {
        const newFormats = selectedFormats.filter((f) => f !== format)
        // Keep at least one format selected
        if (newFormats.length > 0) {
          onChangeFormats(newFormats)
        }
      } else {
        const newFormats = selectedFormats.filter((f) => f !== 'summary')
        onChangeFormats([...newFormats, format])
      }
    }
  }

  return (
    <div className={className}>
      {showLabel && (
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Output Formats
        </label>
      )}

      <div className="relative">
        {/* Selected formats display */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-left transition hover:border-neutral-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        >
          {selectedFormats.map((formatType) => {
            const config = FORMAT_OPTIONS[formatType]
            return (
              <span
                key={formatType}
                className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-700"
              >
                {config?.label || formatType}
              </span>
            )
          })}
          <svg
            className="ml-auto h-4 w-4 text-neutral-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {/* Dropdown menu */}
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Menu */}
            <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg border border-neutral-200 bg-white shadow-lg">
              <div className="p-2">
                <p className="px-2 py-1 text-xs font-semibold text-neutral-500">
                  Select formats
                </p>
                {Object.values(FORMAT_OPTIONS).map((config) => {
                  const isSelected = selectedFormats.includes(config.type)
                  return (
                    <button
                      key={config.type}
                      type="button"
                      onClick={() => handleToggleFormat(config.type)}
                      className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition hover:bg-neutral-50"
                    >
                      <div
                        className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? 'border-primary-600 bg-primary-600'
                            : 'border-neutral-300 bg-white'
                        }`}
                      >
                        {isSelected && (
                          <svg
                            className="h-3 w-3 text-white"
                            fill="currentColor"
                            viewBox="0 0 12 12"
                          >
                            <path d="M3.707 5.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4a1 1 0 00-1.414-1.414L5 6.586 3.707 5.293z" />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-neutral-900">{config.label}</div>
                        <div className="text-xs text-neutral-500">{config.description}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {selectedFormats.includes('summary') && selectedFormats.length > 1 && (
        <p className="mt-1 text-xs text-orange-600">
          Summary cannot be combined with other formats
        </p>
      )}
    </div>
  )
}
