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

export const detectChromeAiCapabilities = (): ChromeAiCapabilities => {
  if (typeof window === 'undefined') return defaultCapabilities

  const ai = (window as typeof window & { ai?: Record<string, unknown> }).ai
  if (!ai) return defaultCapabilities

  return {
    available: true,
    prompt: typeof (ai as Record<string, unknown>).prompt === 'function',
    rewriter: typeof (ai as Record<string, unknown>).rewriter === 'function',
    translator: typeof (ai as Record<string, unknown>).translator === 'function',
    summarizer: typeof (ai as Record<string, unknown>).summarizer === 'function',
    proofreader: typeof (ai as Record<string, unknown>).proofreader === 'function',
  }
}

export const isChromeAiAvailable = () => detectChromeAiCapabilities().available
