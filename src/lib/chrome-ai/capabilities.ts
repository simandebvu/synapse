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
