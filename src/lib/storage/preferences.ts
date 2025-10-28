import { createLocalStorageNamespace } from '@/lib/storage/local-storage'
import type { FormatType } from '@/lib/chrome-ai/types'

export const PreferenceKey = {
  ReadingLevel: 'reading-level',
  TargetLanguage: 'target-language',
  OutputFormat: 'output-format',
  HighContrast: 'high-contrast',
  FormatSelection: 'format-selection',
  FormatPreset: 'format-preset',
  Theme: 'theme',
  FavoriteLanguages: 'favorite-languages',
  ShowComparison: 'show-comparison',
  UseExternalPdfFonts: 'use-external-pdf-fonts',
} as const

export type PreferencesSchema = {
  [PreferenceKey.ReadingLevel]: string
  [PreferenceKey.TargetLanguage]: string
  [PreferenceKey.OutputFormat]: string
  [PreferenceKey.HighContrast]: boolean
  [PreferenceKey.FormatSelection]: FormatType[]
  [PreferenceKey.FormatPreset]: string | null
  [PreferenceKey.Theme]: 'light' | 'dark' | 'system' | 'high-contrast'
  [PreferenceKey.FavoriteLanguages]: string[]
  [PreferenceKey.ShowComparison]: boolean
  [PreferenceKey.UseExternalPdfFonts]: boolean
}

export const preferencesStorage = createLocalStorageNamespace('synapse.preferences')

export const loadPreferences = () => {
  const storedTheme =
    preferencesStorage.get<'light' | 'dark' | 'system' | 'high-contrast'>(
      PreferenceKey.Theme,
      'light',
    ) ?? 'light'
  const storedHighContrast =
    preferencesStorage.get<boolean>(PreferenceKey.HighContrast, false) ?? false
  const effectiveTheme =
    storedTheme === 'high-contrast' || storedHighContrast ? 'high-contrast' : storedTheme

  return {
    readingLevel: preferencesStorage.get<string>(PreferenceKey.ReadingLevel, 'adult') ?? 'adult',
    targetLanguage: preferencesStorage.get<string>(PreferenceKey.TargetLanguage, 'en') ?? 'en',
    outputFormat:
      preferencesStorage.get<string>(PreferenceKey.OutputFormat, 'structured') ?? 'structured',
    highContrast: effectiveTheme === 'high-contrast',
    formatSelection:
      preferencesStorage.get<FormatType[]>(PreferenceKey.FormatSelection, ['paragraphs']) ?? [
        'paragraphs',
      ],
    formatPreset: preferencesStorage.get<string | null>(PreferenceKey.FormatPreset, null),
    theme: effectiveTheme,
    favoriteLanguages:
      preferencesStorage.get<string[]>(PreferenceKey.FavoriteLanguages, [
        'en',
        'es',
        'fr',
        'de',
        'ja',
        'zh-CN',
      ]) ?? ['en', 'es', 'fr', 'de', 'ja', 'zh-CN'],
    showComparison:
      preferencesStorage.get<boolean>(PreferenceKey.ShowComparison, false) ?? false,
    useExternalPdfFonts:
      preferencesStorage.get<boolean>(PreferenceKey.UseExternalPdfFonts, false) ?? false,
  }
}

export const persistPreferences = (updates: Partial<PreferencesSchema>): boolean => {
  const readingLevel = updates[PreferenceKey.ReadingLevel]
  const targetLanguage = updates[PreferenceKey.TargetLanguage]
  const outputFormat = updates[PreferenceKey.OutputFormat]
  const highContrast = updates[PreferenceKey.HighContrast]
  const formatSelection = updates[PreferenceKey.FormatSelection]
  const formatPreset = updates[PreferenceKey.FormatPreset]
  const theme = updates[PreferenceKey.Theme]
  const favoriteLanguages = updates[PreferenceKey.FavoriteLanguages]
  const showComparison = updates[PreferenceKey.ShowComparison]
  const useExternalPdfFonts = updates[PreferenceKey.UseExternalPdfFonts]

  let allSucceeded = true

  if (typeof readingLevel === 'string') {
    allSucceeded = preferencesStorage.set(PreferenceKey.ReadingLevel, readingLevel) && allSucceeded
  }
  if (typeof targetLanguage === 'string') {
    allSucceeded = preferencesStorage.set(PreferenceKey.TargetLanguage, targetLanguage) && allSucceeded
  }
  if (typeof outputFormat === 'string') {
    allSucceeded = preferencesStorage.set(PreferenceKey.OutputFormat, outputFormat) && allSucceeded
  }
  if (typeof highContrast === 'boolean') {
    allSucceeded = preferencesStorage.set(PreferenceKey.HighContrast, highContrast) && allSucceeded
  }
  if (Array.isArray(formatSelection)) {
    allSucceeded = preferencesStorage.set(PreferenceKey.FormatSelection, formatSelection) && allSucceeded
  }
  if (formatPreset !== undefined) {
    allSucceeded = preferencesStorage.set(PreferenceKey.FormatPreset, formatPreset) && allSucceeded
  }
  if (typeof theme === 'string') {
    allSucceeded = preferencesStorage.set(PreferenceKey.Theme, theme) && allSucceeded

    if (highContrast === undefined) {
      if (theme === 'high-contrast') {
        allSucceeded =
          preferencesStorage.set(PreferenceKey.HighContrast, true) && allSucceeded
      } else if (theme !== 'system') {
        allSucceeded =
          preferencesStorage.set(PreferenceKey.HighContrast, false) && allSucceeded
      }
    }
  }
  if (Array.isArray(favoriteLanguages)) {
    allSucceeded = preferencesStorage.set(PreferenceKey.FavoriteLanguages, favoriteLanguages) && allSucceeded
  }
  if (typeof showComparison === 'boolean') {
    allSucceeded = preferencesStorage.set(PreferenceKey.ShowComparison, showComparison) && allSucceeded
  }
  if (typeof useExternalPdfFonts === 'boolean') {
    allSucceeded = preferencesStorage.set(PreferenceKey.UseExternalPdfFonts, useExternalPdfFonts) && allSucceeded
  }

  return allSucceeded
}
