import type { FormatPreset, FormatType } from '@/lib/chrome-ai/types'
import {
  getAllFormats,
  getFormatLabels,
  isValidFormatCombination,
} from '@/constants/formats'
import { FormatPreviewCard } from './FormatPreviewCard'
import { FormatPresetSelector } from './FormatPresetSelector'

interface FormatSelectorProps {
  selectedFormats: FormatType[]
  onChangeFormats: (formats: FormatType[]) => void
  selectedPreset: string | null
  onChangePreset: (presetId: string | null) => void
  className?: string
}

export const FormatSelector = ({
  selectedFormats,
  onChangeFormats,
  selectedPreset,
  onChangePreset,
  className,
}: FormatSelectorProps) => {
  const handleFormatToggle = (type: FormatType) => {
    const isSelected = selectedFormats.includes(type)

    // If toggling summary
    if (type === 'summary') {
      if (isSelected) {
        // Deselecting summary
        onChangeFormats(selectedFormats.filter((f) => f !== type))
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
        // If this would result in empty selection, do nothing (keep at least one format)
      } else {
        // Selecting this format - remove summary if present
        const newFormats = selectedFormats.filter((f) => f !== 'summary')
        onChangeFormats([...newFormats, type])
      }
    }

    // Clear preset when manual selection changes
    if (selectedPreset) {
      onChangePreset(null)
    }
  }

  const handlePresetSelect = (preset: FormatPreset | null) => {
    if (preset) {
      onChangeFormats(preset.formats)
      onChangePreset(preset.id)
    } else {
      onChangePreset(null)
    }
  }

  return (
    <div className={className}>
      {/* Preset selector */}
      <FormatPresetSelector
        selectedPresetId={selectedPreset}
        onSelectPreset={handlePresetSelect}
      />

      {/* Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-neutral-200 dark:border-neutral-700" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-2 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
            or choose individual formats
          </span>
        </div>
      </div>

      {/* Format grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {getAllFormats().map((config) => (
          <FormatPreviewCard
            key={config.type}
            config={config}
            isSelected={selectedFormats.includes(config.type)}
            onToggle={handleFormatToggle}
          />
        ))}
      </div>

      {/* Selected formats summary */}
      {selectedFormats.length > 0 && isValidFormatCombination(selectedFormats) && (
        <div className="mt-6 rounded-xl border border-primary-200 bg-primary-50 p-4 hc-surface hc-surface--active dark:border-primary-500/40 dark:bg-primary-900/30">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary-600 hc-icon-accent dark:text-primary-200"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="text-sm font-semibold text-primary-900 hc-text-accent dark:text-primary-100">
                {selectedFormats.length} format{selectedFormats.length > 1 ? 's' : ''} selected
              </p>
              <p className="mt-1 text-xs text-primary-700 hc-text-accent dark:text-primary-200">
                Your content will be restructured into: {getFormatLabels(selectedFormats)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Warning for invalid combinations */}
      {!isValidFormatCombination(selectedFormats) && (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-500/40 dark:bg-orange-900/30">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-orange-600 dark:text-orange-300"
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
            <div>
              <p className="text-sm font-semibold text-orange-900 dark:text-orange-200">Invalid format combination</p>
              <p className="mt-1 text-xs text-orange-700 dark:text-orange-200/80">
                Please select at least one format.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
