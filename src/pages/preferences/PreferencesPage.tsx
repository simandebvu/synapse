import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormatType, ReadingLevel } from '@/lib/chrome-ai'
import { getAllReadingLevels } from '@/lib/chrome-ai'
import { ReadingLevelSelector, FormatSelector } from '@/components/preferences'
import {
  PreferenceKey,
  loadPreferences,
  persistPreferences,
} from '@/lib/storage/preferences'
import { isValidFormatCombination } from '@/constants/formats'

const readingLevels = getAllReadingLevels()
const ADULT_LEVEL =
  readingLevels.find((level) => level.level === 'adult')?.level ?? readingLevels[readingLevels.length - 1]?.level ?? 'adult'

export const PreferencesPage = () => {
  const levelSet = useMemo(
    () => new Set<ReadingLevel>(readingLevels.map((level) => level.level)),
    []
  )

  const labelMap = useMemo(() => {
    const entries = readingLevels.map((level) => [level.level, level.label] as const)
    return new Map<ReadingLevel, string>(entries)
  }, [])

  const normalizeReadingLevel = useCallback(
    (value: string | null | undefined): ReadingLevel => {
      if (value && levelSet.has(value as ReadingLevel)) {
        return value as ReadingLevel
      }
      return ADULT_LEVEL as ReadingLevel
    },
    [levelSet]
  )

  const [savedReadingLevel, setSavedReadingLevel] = useState<ReadingLevel>(ADULT_LEVEL as ReadingLevel)
  const [targetReadingLevel, setTargetReadingLevel] = useState<ReadingLevel>(ADULT_LEVEL as ReadingLevel)
  const [showComparison, setShowComparison] = useState<boolean>(false)

  // Format selection state
  const [savedFormats, setSavedFormats] = useState<FormatType[]>(['paragraphs'])
  const [selectedFormats, setSelectedFormats] = useState<FormatType[]>(['paragraphs'])
  const [savedPreset, setSavedPreset] = useState<string | null>(null)
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)

  useEffect(() => {
    const preferences = loadPreferences()
    const normalized = normalizeReadingLevel(preferences.readingLevel)
    setSavedReadingLevel(normalized)
    setTargetReadingLevel(normalized)

    // Load format preferences
    setSavedFormats(preferences.formatSelection || ['paragraphs'])
    setSelectedFormats(preferences.formatSelection || ['paragraphs'])
    setSavedPreset(preferences.formatPreset || null)
    setSelectedPreset(preferences.formatPreset || null)
  }, [normalizeReadingLevel])

  const hasPendingChanges =
    targetReadingLevel !== savedReadingLevel ||
    JSON.stringify(selectedFormats) !== JSON.stringify(savedFormats) ||
    selectedPreset !== savedPreset

  const canSave = hasPendingChanges && isValidFormatCombination(selectedFormats)

  const handleSave = () => {
    // Validate format combination before saving
    if (!isValidFormatCombination(selectedFormats)) {
      console.error('Invalid format combination, cannot save')
      return
    }

    persistPreferences({
      [PreferenceKey.ReadingLevel]: targetReadingLevel,
      [PreferenceKey.FormatSelection]: selectedFormats,
      [PreferenceKey.FormatPreset]: selectedPreset,
    })
    setSavedReadingLevel(targetReadingLevel)
    setSavedFormats(selectedFormats)
    setSavedPreset(selectedPreset)
  }

  const handleReset = () => {
    setTargetReadingLevel(savedReadingLevel)
    setSelectedFormats(savedFormats)
    setSelectedPreset(savedPreset)
  }

  return (
    <div className="grid gap-6">
      <header className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
        <div className="grid gap-2">
          <h1 className="font-display text-3xl font-semibold text-neutral-900">Preferences</h1>
          <p className="max-w-2xl text-sm text-neutral-600">
            Configure default reading levels, language preferences, and output formats. These
            preferences personalize how the Chrome AI services rewrite and present content for you.
          </p>
        </div>
      </header>

      <section className="grid gap-6 rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
        <div className="grid gap-2">
          <h2 className="text-xl font-semibold text-neutral-900">Reading level defaults</h2>
          <p className="text-sm text-neutral-600">
            Choose the target reading level Chrome AI should use when simplifying articles or
            documents. You can still adjust levels inline on any rewrite surface.
          </p>
        </div>

        <ReadingLevelSelector
          currentLevel={savedReadingLevel}
          targetLevel={targetReadingLevel}
          onChangeLevel={setTargetReadingLevel}
          showComparison={showComparison}
          onToggleComparison={setShowComparison}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-6">
          <div className="text-sm text-neutral-600">
            {hasPendingChanges ? (
              <span className="font-medium text-neutral-800">
                Target level set to {labelMap.get(targetReadingLevel) ?? targetReadingLevel}. Save
                changes to update your default.
              </span>
            ) : (
              <span>
                Your default reading level is set to{' '}
                {labelMap.get(savedReadingLevel) ?? savedReadingLevel}.
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={!hasPendingChanges}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className="rounded-lg bg-primary-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Save changes
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
        <div className="grid gap-2">
          <h2 className="text-xl font-semibold text-neutral-900">
            Content restructuring formats
          </h2>
          <p className="text-sm text-neutral-600">
            Choose how you want content to be restructured. You can select multiple formats or use
            quick presets for common combinations.
          </p>
        </div>

        <FormatSelector
          selectedFormats={selectedFormats}
          onChangeFormats={setSelectedFormats}
          selectedPreset={selectedPreset}
          onChangePreset={setSelectedPreset}
        />
      </section>
    </div>
  )
}
