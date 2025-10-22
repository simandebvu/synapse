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
} as const

export type PreferencesSchema = {
  [PreferenceKey.ReadingLevel]: string
  [PreferenceKey.TargetLanguage]: string
  [PreferenceKey.OutputFormat]: string
  [PreferenceKey.HighContrast]: boolean
  [PreferenceKey.FormatSelection]: FormatType[]
  [PreferenceKey.FormatPreset]: string | null
  [PreferenceKey.Theme]: 'light' | 'dark' | 'system'
  [PreferenceKey.FavoriteLanguages]: string[]
  [PreferenceKey.ShowComparison]: boolean
}

export const preferencesStorage = createLocalStorageNamespace('synapse.preferences')

export const loadPreferences = () => ({
  readingLevel: preferencesStorage.get<string>(PreferenceKey.ReadingLevel, 'adult') ?? 'adult',
  targetLanguage: preferencesStorage.get<string>(PreferenceKey.TargetLanguage, 'en') ?? 'en',
  outputFormat:
    preferencesStorage.get<string>(PreferenceKey.OutputFormat, 'structured') ?? 'structured',
  highContrast: preferencesStorage.get<boolean>(PreferenceKey.HighContrast, false) ?? false,
  formatSelection:
    preferencesStorage.get<FormatType[]>(PreferenceKey.FormatSelection, ['paragraphs']) ?? [
      'paragraphs',
    ],
  formatPreset: preferencesStorage.get<string | null>(PreferenceKey.FormatPreset, null),
  theme:
    preferencesStorage.get<'light' | 'dark' | 'system'>(PreferenceKey.Theme, 'light') ?? 'light',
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
})

export const persistPreferences = (updates: Partial<PreferencesSchema>) => {
  const readingLevel = updates[PreferenceKey.ReadingLevel]
  const targetLanguage = updates[PreferenceKey.TargetLanguage]
  const outputFormat = updates[PreferenceKey.OutputFormat]
  const highContrast = updates[PreferenceKey.HighContrast]
  const formatSelection = updates[PreferenceKey.FormatSelection]
  const formatPreset = updates[PreferenceKey.FormatPreset]
  const theme = updates[PreferenceKey.Theme]
  const favoriteLanguages = updates[PreferenceKey.FavoriteLanguages]
  const showComparison = updates[PreferenceKey.ShowComparison]

  if (typeof readingLevel === 'string') {
    preferencesStorage.set(PreferenceKey.ReadingLevel, readingLevel)
  }
  if (typeof targetLanguage === 'string') {
    preferencesStorage.set(PreferenceKey.TargetLanguage, targetLanguage)
  }
  if (typeof outputFormat === 'string') {
    preferencesStorage.set(PreferenceKey.OutputFormat, outputFormat)
  }
  if (typeof highContrast === 'boolean') {
    preferencesStorage.set(PreferenceKey.HighContrast, highContrast)
  }
  if (Array.isArray(formatSelection)) {
    preferencesStorage.set(PreferenceKey.FormatSelection, formatSelection)
  }
  if (formatPreset !== undefined) {
    preferencesStorage.set(PreferenceKey.FormatPreset, formatPreset)
  }
  if (typeof theme === 'string') {
    preferencesStorage.set(PreferenceKey.Theme, theme)
  }
  if (Array.isArray(favoriteLanguages)) {
    preferencesStorage.set(PreferenceKey.FavoriteLanguages, favoriteLanguages)
  }
  if (typeof showComparison === 'boolean') {
    preferencesStorage.set(PreferenceKey.ShowComparison, showComparison)
  }
}
