// Chrome AI Built-in APIs Type Definitions

/**
 * Availability states for Chrome AI APIs
 * @see https://developer.chrome.com/docs/ai/rewriter-api
 */
export type AICapabilityAvailability = 'unavailable' | 'available' | 'downloadable'

// Rewriter API Types
export type AIRewriterTone = 'more-formal' | 'as-is' | 'more-casual'
export type AIRewriterFormat = 'as-is' | 'markdown' | 'plain-text'
export type AIRewriterLength = 'shorter' | 'as-is' | 'longer'

/**
 * Supported output languages for the Rewriter API
 */
export type AIRewriterLanguage = 'en' | 'es' | 'ja'

export interface AIRewriterCreateOptions {
  /**
   * Shared context that applies to all rewriting operations
   * Provides background information for better results
   */
  sharedContext?: string

  /**
   * The tone of the rewritten text
   * @default 'as-is'
   */
  tone?: AIRewriterTone

  /**
   * The format of the rewritten text
   * @default 'as-is'
   */
  format?: AIRewriterFormat

  /**
   * The length of the rewritten text relative to the input
   * @default 'as-is'
   */
  length?: AIRewriterLength

  /**
   * Output language for the rewritten text
   * Required for optimal output quality and safety attestation
   * Supported languages: en (English), es (Spanish), ja (Japanese)
   * @default 'en'
   */
  language?: AIRewriterLanguage

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AIRewriteOptions {
  /**
   * Additional context specific to this rewriting operation
   * Complements the sharedContext from create()
   */
  context?: string

  /**
   * Override the default tone for this specific rewrite
   */
  tone?: AIRewriterTone

  /**
   * Override the default format for this specific rewrite
   */
  format?: AIRewriterFormat

  /**
   * Override the default length for this specific rewrite
   */
  length?: AIRewriterLength

  /**
   * Signal to abort this specific rewrite operation
   */
  signal?: AbortSignal
}

export interface AIModelDownloadProgress {
  /**
   * Number of bytes downloaded so far
   */
  loaded: number

  /**
   * Total number of bytes to download
   */
  total: number
}

export interface AIRewriter {
  /**
   * Rewrite text without streaming
   * @param input - The text to rewrite
   * @param options - Options for this specific rewrite operation
   * @returns The rewritten text
   */
  rewrite(input: string, options?: AIRewriteOptions): Promise<string>

  /**
   * Rewrite text with streaming output
   * @param input - The text to rewrite
   * @param options - Options for this specific rewrite operation
   * @returns An async iterable that yields chunks of the rewritten text
   */
  rewriteStreaming(input: string, options?: AIRewriteOptions): AsyncIterable<string>

  /**
   * Destroy the rewriter instance and free up resources
   */
  destroy(): void
}

export interface AIRewriterFactory {
  /**
   * Create a new rewriter instance
   * @param options - Configuration options for the rewriter
   * @returns A promise that resolves to a rewriter instance
   */
  create(options?: AIRewriterCreateOptions): Promise<AIRewriter>

  /**
   * Check if the rewriter API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>
}

/**
 * Chrome Rewriter API - Global Rewriter object
 * @see https://developer.chrome.com/docs/ai/rewriter-api
 *
 * Note: The Rewriter API uses a global `Rewriter` object, NOT window.ai.rewriter
 * This is different from other Chrome AI APIs (Prompt, Translation) which use window.ai.*
 */
declare global {
  /**
   * The global Rewriter API factory
   * Available as `self.Rewriter` or just `Rewriter` in browser context
   */
  const Rewriter: AIRewriterFactory | undefined

  interface Window {
    /**
     * Legacy window.ai namespace (used by Prompt API, Translation API, etc.)
     * NOTE: Rewriter API does NOT use this - it uses global `Rewriter` instead
     */
    ai?: {
      languageModel?: unknown
      translator?: unknown
      summarizer?: unknown
      writer?: unknown
    }
  }

  interface WindowEventMap {
    'ai-capability-available': CustomEvent<{ capability: string }>
  }
}

// Reading Level Presets
export type ReadingLevel = 'elementary' | 'middle-school' | 'high-school' | 'adult'

export interface ReadingLevelConfig {
  level: ReadingLevel
  label: string
  description: string
  tone: AIRewriterTone
  length: AIRewriterLength
}

// Error Types
export type RewriterErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'INITIALIZATION_FAILED'
  | 'REWRITE_FAILED'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'UNKNOWN_ERROR'
