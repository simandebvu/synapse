import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormatType, ReadingLevel } from '@/lib/chrome-ai'
import { getAllReadingLevels } from '@/lib/chrome-ai'
import { ReadingLevelSelector, FormatSelector, LanguageCard } from '@/components/preferences'
import {
  PreferenceKey,
  loadPreferences,
  persistPreferences,
  preferencesStorage,
} from '@/lib/storage/preferences'
import { isValidFormatCombination } from '@/constants/formats'
import { LanguageSelector } from '@/components/input/LanguageSelector'
import { LANGUAGE_OPTIONS } from '@/constants/languages'
import { ThemeSelector } from '@/components/preferences'
import { useTheme } from '@/hooks/useTheme'
import { useToast } from '@/hooks/useToast'

const readingLevels = getAllReadingLevels()
const ADULT_LEVEL =
  readingLevels.find((level) => level.level === 'adult')?.level ?? readingLevels[readingLevels.length - 1]?.level ?? 'adult'
const VISIBLE_LANGUAGES = 12

export const PreferencesPage = () => {
  const { theme, setTheme } = useTheme()
  const { showSuccess, showError } = useToast()

  const levelSet = useMemo(
    () => new Set<ReadingLevel>(readingLevels.map((level) => level.level)),
    []
  )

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
  const [savedShowComparison, setSavedShowComparison] = useState<boolean>(false)
  const [showComparison, setShowComparison] = useState<boolean>(false)

  // Format selection state
  const [savedFormats, setSavedFormats] = useState<FormatType[]>(['paragraphs'])
  const [selectedFormats, setSelectedFormats] = useState<FormatType[]>(['paragraphs'])
  const [savedPreset, setSavedPreset] = useState<string | null>(null)
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)

  // Language preferences state
  const [savedTargetLanguage, setSavedTargetLanguage] = useState<string>('en')
  const [targetLanguage, setTargetLanguage] = useState<string>('en')
  const [savedFavoriteLanguages, setSavedFavoriteLanguages] = useState<string[]>([])
  const [favoriteLanguages, setFavoriteLanguages] = useState<string[]>([])

  // Reset confirmation state
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  useEffect(() => {
    const preferences = loadPreferences()

    const normalized = normalizeReadingLevel(preferences.readingLevel)
    setSavedReadingLevel(normalized)
    setTargetReadingLevel(normalized)
    setSavedShowComparison(preferences.showComparison)
    setShowComparison(preferences.showComparison)

    // Load format preferences
    setSavedFormats(preferences.formatSelection || ['paragraphs'])
    setSelectedFormats(preferences.formatSelection || ['paragraphs'])
    setSavedPreset(preferences.formatPreset || null)
    setSelectedPreset(preferences.formatPreset || null)

    // Load language preferences
    setSavedTargetLanguage(preferences.targetLanguage)
    setTargetLanguage(preferences.targetLanguage)
    setSavedFavoriteLanguages(preferences.favoriteLanguages)
    setFavoriteLanguages(preferences.favoriteLanguages)
  }, [normalizeReadingLevel])

  const hasPendingChanges =
    targetReadingLevel !== savedReadingLevel ||
    showComparison !== savedShowComparison ||
    JSON.stringify(selectedFormats) !== JSON.stringify(savedFormats) ||
    selectedPreset !== savedPreset ||
    targetLanguage !== savedTargetLanguage ||
    JSON.stringify(favoriteLanguages) !== JSON.stringify(savedFavoriteLanguages)

  const canSave = hasPendingChanges && isValidFormatCombination(selectedFormats)

  const handleSave = () => {
    // Validate format combination before saving
    if (!isValidFormatCombination(selectedFormats)) {
      console.error('Invalid format combination, cannot save')
      showError('Invalid format selection', {
        message: 'Please choose at least one format before saving.',
      })
      return
    }

    const saved = persistPreferences({
      [PreferenceKey.ReadingLevel]: targetReadingLevel,
      [PreferenceKey.ShowComparison]: showComparison,
      [PreferenceKey.FormatSelection]: selectedFormats,
      [PreferenceKey.FormatPreset]: selectedPreset,
      [PreferenceKey.TargetLanguage]: targetLanguage,
      [PreferenceKey.FavoriteLanguages]: favoriteLanguages,
    })
    if (!saved) {
      showError('Preferences not saved', {
        message: 'Something went wrong while saving. Please try again.',
      })
      return
    }
    setSavedReadingLevel(targetReadingLevel)
    setSavedShowComparison(showComparison)
    setSavedFormats(selectedFormats)
    setSavedPreset(selectedPreset)
    setSavedTargetLanguage(targetLanguage)
    setSavedFavoriteLanguages(favoriteLanguages)

    showSuccess('Preferences saved', {
      message: 'Your defaults will now be used across Synapse.',
      duration: 4000,
    })
  }

  const handleReset = () => {
    setTargetReadingLevel(savedReadingLevel)
    setShowComparison(savedShowComparison)
    setSelectedFormats(savedFormats)
    setSelectedPreset(savedPreset)
    setTargetLanguage(savedTargetLanguage)
    setFavoriteLanguages(savedFavoriteLanguages)
  }

  const handleToggleFavorite = (code: string) => {
    setFavoriteLanguages((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    )
  }

  const resetAllPreferences = () => {
    // Clear all preferences from storage
    preferencesStorage.clear()

    // Reload defaults
    const defaults = loadPreferences()
    const normalized = normalizeReadingLevel(defaults.readingLevel)

    // Reset all state to defaults
    setSavedReadingLevel(normalized)
    setTargetReadingLevel(normalized)
    setSavedShowComparison(defaults.showComparison)
    setShowComparison(defaults.showComparison)
    setSavedFormats(defaults.formatSelection)
    setSelectedFormats(defaults.formatSelection)
    setSavedPreset(defaults.formatPreset)
    setSelectedPreset(defaults.formatPreset)
    setSavedTargetLanguage(defaults.targetLanguage)
    setTargetLanguage(defaults.targetLanguage)
    setSavedFavoriteLanguages(defaults.favoriteLanguages)
    setFavoriteLanguages(defaults.favoriteLanguages)
    setTheme('light')

    setShowResetConfirm(false)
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
          <h2 className="text-xl font-semibold text-neutral-900">Appearance</h2>
          <p className="text-sm text-neutral-600">
            Choose how Synapse looks and feels. Theme changes apply immediately across all pages.
          </p>
        </div>

        <ThemeSelector currentTheme={theme} onThemeChange={setTheme} />

        <div className="rounded-xl border border-primary-200 bg-primary-50 p-4 dark:border-primary-500/40 dark:bg-primary-900/30">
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
            <div>
              <p className="text-sm font-semibold text-primary-900 dark:text-primary-100">Theme preference</p>
              <p className="mt-1 text-xs text-primary-700 dark:text-primary-200">
                Currently using <span className="font-semibold">{theme}</span> mode. Your
                preference is saved automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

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
      </section>

      <section className="grid gap-6 rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
        <div className="grid gap-2">
          <h2 className="text-xl font-semibold text-neutral-900">Language preferences</h2>
          <p className="text-sm text-neutral-600">
            Set your default target language and select your frequently used languages to pin them
            for quick access throughout the app.
          </p>
        </div>

        <div className="grid gap-6">
          <div>
            <LanguageSelector
              label="Default Target Language"
              value={targetLanguage}
              onChange={setTargetLanguage}
              languages={LANGUAGE_OPTIONS}
              favorites={favoriteLanguages}
              onToggleFavorite={handleToggleFavorite}
              helperText="This language will be pre-selected when you translate content"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral-900">
              Favorite Languages
            </label>
            <p className="mt-1 text-xs text-neutral-600">
              Select languages you use frequently. They'll appear at the top of language dropdowns.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {LANGUAGE_OPTIONS.slice(0, VISIBLE_LANGUAGES).map((language) => (
                <LanguageCard
                  key={language.code}
                  code={language.code}
                  name={language.name}
                  isFavorite={favoriteLanguages.includes(language.code)}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-primary-600 hover:text-primary-700">
                Show all {LANGUAGE_OPTIONS.length} languages
              </summary>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {LANGUAGE_OPTIONS.slice(VISIBLE_LANGUAGES).map((language) => (
                  <LanguageCard
                    key={language.code}
                    code={language.code}
                    name={language.name}
                    isFavorite={favoriteLanguages.includes(language.code)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            </details>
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

      {hasPendingChanges && (
        <section className="rounded-3xl border border-primary-200 bg-primary-50 p-6 shadow-soft sm:p-8 dark:border-primary-500/40 dark:bg-primary-900/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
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
              <div>
                <p className="text-sm font-semibold text-primary-900 dark:text-primary-100">Unsaved changes</p>
                <p className="mt-1 text-xs text-primary-700 dark:text-primary-200">
                  You have unsaved changes to your preferences. Click Save to apply them.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-primary-300 bg-white px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 dark:border-primary-500/60 dark:bg-primary-900/30 dark:text-primary-100 dark:hover:bg-primary-900/50"
              >
                Discard changes
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="rounded-lg bg-synapse-600 px-5 py-2 text-sm font-semibold text-white shadow-brand hover:bg-synapse-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Save changes
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-orange-200 bg-orange-50 p-8 shadow-soft sm:p-12">
        <div className="grid gap-4">
          <div className="grid gap-2">
            <h2 className="text-xl font-semibold text-orange-900">Reset all preferences</h2>
            <p className="text-sm text-orange-700">
              Clear all saved preferences and restore default settings. This action cannot be
              undone.
            </p>
          </div>

          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="w-fit rounded-lg border border-orange-300 bg-white px-5 py-2 text-sm font-semibold text-orange-700 shadow hover:bg-orange-50"
            >
              Reset to defaults
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-orange-300 bg-white p-4">
              <svg
                className="h-6 w-6 text-orange-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-orange-900">Are you sure?</p>
                <p className="text-xs text-orange-700">
                  This will reset all preferences to their default values.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={resetAllPreferences}
                  className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white shadow hover:bg-orange-700"
                >
                  Reset all
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
