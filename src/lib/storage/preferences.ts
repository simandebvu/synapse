import { createLocalStorageNamespace } from '@/lib/storage/local-storage'

export const PreferenceKey = {
  ReadingLevel: 'reading-level',
  TargetLanguage: 'target-language',
  OutputFormat: 'output-format',
  HighContrast: 'high-contrast',
} as const

type PreferenceKeyValue = (typeof PreferenceKey)[keyof typeof PreferenceKey]

export type PreferencesSchema = Record<PreferenceKeyValue, string | boolean>

export const preferencesStorage = createLocalStorageNamespace('synapse.preferences')

export const loadPreferences = () => ({
  readingLevel: preferencesStorage.get<string>(PreferenceKey.ReadingLevel, 'adult'),
  targetLanguage: preferencesStorage.get<string>(PreferenceKey.TargetLanguage, 'en'),
  outputFormat: preferencesStorage.get<string>(PreferenceKey.OutputFormat, 'structured'),
  highContrast: preferencesStorage.get<boolean>(PreferenceKey.HighContrast, false),
})

export const persistPreferences = (updates: Partial<PreferencesSchema>) => {
  const readingLevel = updates[PreferenceKey.ReadingLevel]
  const targetLanguage = updates[PreferenceKey.TargetLanguage]
  const outputFormat = updates[PreferenceKey.OutputFormat]
  const highContrast = updates[PreferenceKey.HighContrast]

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
}
