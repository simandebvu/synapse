import { createLocalStorageNamespace } from '@/lib/storage/local-storage'
import type { FormatType } from '@/lib/chrome-ai/types'

export const PreferenceKey = {
  ReadingLevel: 'reading-level',
  TargetLanguage: 'target-language',
  OutputFormat: 'output-format',
  HighContrast: 'high-contrast',
  FormatSelection: 'format-selection',
  FormatPreset: 'format-preset',
} as const

export type PreferencesSchema = {
  [PreferenceKey.ReadingLevel]: string
  [PreferenceKey.TargetLanguage]: string
  [PreferenceKey.OutputFormat]: string
  [PreferenceKey.HighContrast]: boolean
  [PreferenceKey.FormatSelection]: FormatType[]
  [PreferenceKey.FormatPreset]: string | null
}

export const preferencesStorage = createLocalStorageNamespace('synapse.preferences')

export const loadPreferences = () => ({
  readingLevel: preferencesStorage.get<string>(PreferenceKey.ReadingLevel, 'adult'),
  targetLanguage: preferencesStorage.get<string>(PreferenceKey.TargetLanguage, 'en'),
  outputFormat: preferencesStorage.get<string>(PreferenceKey.OutputFormat, 'structured'),
  highContrast: preferencesStorage.get<boolean>(PreferenceKey.HighContrast, false),
  formatSelection: preferencesStorage.get<FormatType[]>(PreferenceKey.FormatSelection, [
    'paragraphs',
  ]),
  formatPreset: preferencesStorage.get<string | null>(PreferenceKey.FormatPreset, null),
})

export const persistPreferences = (updates: Partial<PreferencesSchema>) => {
  const readingLevel = updates[PreferenceKey.ReadingLevel]
  const targetLanguage = updates[PreferenceKey.TargetLanguage]
  const outputFormat = updates[PreferenceKey.OutputFormat]
  const highContrast = updates[PreferenceKey.HighContrast]
  const formatSelection = updates[PreferenceKey.FormatSelection]
  const formatPreset = updates[PreferenceKey.FormatPreset]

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
}
