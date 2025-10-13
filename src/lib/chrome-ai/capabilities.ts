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
}

/**
 * Detect which Chrome AI APIs are available in the current environment
 *
 * Note: Different APIs use different namespaces:
 * - Rewriter API: global `Rewriter` object (self.Rewriter)
 * - Other APIs: window.ai.* (prompt, translator, summarizer, etc.)
 *
 * @returns Object indicating which APIs are available
 */
export const detectChromeAiCapabilities = (): ChromeAiCapabilities => {
  if (typeof self === 'undefined') return defaultCapabilities

  // Check for Rewriter API (uses global Rewriter, not window.ai)
  const hasRewriter = 'Rewriter' in self && typeof Rewriter !== 'undefined'

  // Check for other APIs under window.ai
  const ai = (window as typeof window & { ai?: Record<string, unknown> }).ai
  const hasWindowAi = ai !== undefined

  return {
    available: hasRewriter || hasWindowAi,
    prompt: hasWindowAi && typeof (ai as Record<string, unknown>).languageModel === 'object',
    rewriter: hasRewriter, // Global Rewriter object
    translator: hasWindowAi && typeof (ai as Record<string, unknown>).translator === 'object',
    summarizer: hasWindowAi && typeof (ai as Record<string, unknown>).summarizer === 'object',
    proofreader: false, // Not yet available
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
  try {
    if ('Translator' in self && typeof Translator !== 'undefined') {
      status.translator = await Translator.availability()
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
