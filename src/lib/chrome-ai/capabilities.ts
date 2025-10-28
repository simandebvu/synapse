import type { AICapabilityAvailability } from './types'

/**
 * Capabilities available in Chrome AI Built-in APIs
 * @see https://developer.chrome.com/docs/ai/built-in-apis
 */
export type ChromeAiCapabilities = {
  available: boolean
  prompt: boolean
  rewriter: boolean
  translator: boolean
  summarizer: boolean
  proofreader: boolean
  writer: boolean
}

/**
 * Detailed availability status for each Chrome AI API
 * Includes whether APIs need downloading
 */
export type ChromeAiAvailabilityStatus = {
  prompt: AICapabilityAvailability
  rewriter: AICapabilityAvailability
  translator: AICapabilityAvailability
  languageDetector: AICapabilityAvailability
  proofreader: AICapabilityAvailability
  writer: AICapabilityAvailability
}

/**
 * Comprehensive report of Chrome AI capabilities and availability
 */
export type ChromeAiAvailabilityReport = {
  capabilities: ChromeAiCapabilities
  availabilityStatus: ChromeAiAvailabilityStatus
  hasAnyAvailable: boolean
  needsDownload: boolean
}

const defaultCapabilities: ChromeAiCapabilities = {
  available: false,
  prompt: false,
  rewriter: false,
  translator: false,
  summarizer: false,
  proofreader: false,
  writer: false,
}

/**
 * Detect which Chrome AI APIs are available in the current environment
 *
 * Note: All Chrome AI APIs use global objects:
 * - Prompt API: global `LanguageModel` object (self.LanguageModel)
 * - Rewriter API: global `Rewriter` object (self.Rewriter)
 * - Translator API: global `Translator` object (self.Translator)
 * - Language Detector API: global `LanguageDetector` object (self.LanguageDetector)
 * - Writer API: global `Writer` object (self.Writer) [Chrome 137+]
 * - Proofreader API: global `Proofreader` object (self.Proofreader) [Chrome 137+]
 * - Summarizer API: global `Summarizer` object (self.Summarizer) [future]
 *
 * @returns Object indicating which APIs are available
 */
export const detectChromeAiCapabilities = (): ChromeAiCapabilities => {
  if (typeof self === 'undefined') return defaultCapabilities

  // Check for each API using global objects
  const hasPrompt = 'LanguageModel' in self && typeof self.LanguageModel !== 'undefined'
  const hasRewriter = 'Rewriter' in self && typeof self.Rewriter !== 'undefined'
  const hasTranslator = 'Translator' in self && typeof self.Translator !== 'undefined'
  const hasSummarizer = 'Summarizer' in self && typeof self.Summarizer !== 'undefined'
  const hasWriter = 'Writer' in self && typeof self.Writer !== 'undefined'
  const hasProofreader = 'Proofreader' in self && typeof self.Proofreader !== 'undefined'

  return {
    available: hasPrompt || hasRewriter || hasTranslator || hasSummarizer || hasWriter || hasProofreader,
    prompt: hasPrompt,
    rewriter: hasRewriter,
    translator: hasTranslator,
    summarizer: hasSummarizer,
    proofreader: hasProofreader,
    writer: hasWriter,
  }
}

export const isChromeAiAvailable = () => detectChromeAiCapabilities().available

/**
 * Check detailed availability status for all Chrome AI APIs
 * This performs async checks to determine if APIs are available, downloadable, or unavailable
 *
 * @returns Promise resolving to detailed availability status for each API
 * @see https://developer.chrome.com/docs/ai/built-in-apis
 */
export const detectChromeAiAvailabilityStatus = async (): Promise<ChromeAiAvailabilityStatus> => {
  const status: ChromeAiAvailabilityStatus = {
    prompt: 'unavailable',
    rewriter: 'unavailable',
    translator: 'unavailable',
    languageDetector: 'unavailable',
    proofreader: 'unavailable',
    writer: 'unavailable',
  }

  // Early return if not in browser environment
  if (typeof self === 'undefined') {
    return status
  }

  // Check Prompt API (LanguageModel)
  try {
    if ('LanguageModel' in self && typeof LanguageModel !== 'undefined') {
      status.prompt = await LanguageModel.availability()
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  // Check Rewriter API
  try {
    if ('Rewriter' in self && typeof Rewriter !== 'undefined') {
      status.rewriter = await Rewriter.availability()
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  // Check Translator API
  // Note: Translator.availability() requires language pair, so we check a common pair (en-es)
  try {
    if ('Translator' in self && typeof Translator !== 'undefined') {
      status.translator = await Translator.availability({
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  // Check Language Detector API
  try {
    if ('LanguageDetector' in self && typeof LanguageDetector !== 'undefined') {
      status.languageDetector = await LanguageDetector.availability()
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  // Check Writer API (Chrome 137+)
  try {
    if ('Writer' in self && typeof self.Writer !== 'undefined' && self.Writer) {
      const writerAPI = self.Writer as { availability: () => Promise<AICapabilityAvailability> }
      status.writer = await writerAPI.availability()
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  // Check Proofreader API (Chrome 137+)
  try {
    if ('Proofreader' in self && typeof self.Proofreader !== 'undefined' && self.Proofreader) {
      const proofreaderAPI = self.Proofreader as { availability: () => Promise<AICapabilityAvailability> }
      status.proofreader = await proofreaderAPI.availability()
    }
  } catch {
    // Keep default 'unavailable' status on error
  }

  return status
}

/**
 * Get a comprehensive report of Chrome AI capabilities and availability
 * Combines synchronous capability detection with async availability checks
 *
 * @returns Promise resolving to complete availability report
 */
export const getChromeAiAvailabilityReport = async (): Promise<ChromeAiAvailabilityReport> => {
  const capabilities = detectChromeAiCapabilities()
  const availabilityStatus = await detectChromeAiAvailabilityStatus()

  // Check if any API is available
  const hasAnyAvailable = Object.values(availabilityStatus).some(
    (status) => status === 'available'
  )

  // Check if any API needs download
  const needsDownload = Object.values(availabilityStatus).some(
    (status) => status === 'downloadable'
  )

  return {
    capabilities,
    availabilityStatus,
    hasAnyAvailable,
    needsDownload,
  }
}

/**
 * Quick check if a specific API is ready to use (without downloading)
 *
 * @param apiName - The name of the API to check
 * @returns Promise resolving to true if the API is immediately available
 */
export const isApiReady = async (
  apiName: keyof ChromeAiAvailabilityStatus
): Promise<boolean> => {
  const status = await detectChromeAiAvailabilityStatus()
  return status[apiName] === 'available'
}

/**
 * Check if any Chrome AI API is ready to use
 * Useful for showing general availability status
 *
 * @returns Promise resolving to true if at least one API is available
 */
export const hasAnyChromeAiApiAvailable = async (): Promise<boolean> => {
  const report = await getChromeAiAvailabilityReport()
  return report.hasAnyAvailable
}
