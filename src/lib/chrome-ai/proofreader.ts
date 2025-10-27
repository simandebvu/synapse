import { reportError } from '@/lib/errors/report-error'
import { ProofreaderError, isProofreaderError, isProofreaderAbortError } from './errors'
import { ErrorMessages } from './errors/errorMessages'
import type {
  AICapabilityAvailability,
  AIProofreader,
  AIProofreaderCreateOptions,
  ProofreadResult,
  Correction,
} from './types'

/**
 * Check if the Proofreader API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/proofreader-api
 */
export const checkProofreaderAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    // Check if we're in a browser environment
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    // Check if Proofreader API exists (global Proofreader object)
    if (!('Proofreader' in self) || typeof Proofreader === 'undefined') {
      return 'unavailable'
    }

    // Check the availability status
    const availability = await Proofreader.availability()
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkProofreaderAvailability' },
      severity: 'warning',
      source: 'chrome-ai:proofreader',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Proofreader API is ready to use (without downloading)
 * @returns Promise resolving to true if immediately available
 */
export const isProofreaderReady = async (): Promise<boolean> => {
  const availability = await checkProofreaderAvailability()
  return availability === 'available'
}

/**
 * Create a Proofreader instance with the specified configuration
 * @param options - Configuration options for the proofreader
 * @returns Promise resolving to a Proofreader instance
 * @throws ProofreaderError if creation fails
 * @see https://developer.chrome.com/docs/ai/proofreader-api
 */
export const createProofreader = async (
  options?: AIProofreaderCreateOptions
): Promise<AIProofreader> => {
  try {
    // Check if browser environment
    if (typeof self === 'undefined') {
      throw new ProofreaderError(ErrorMessages.Proofreader.browserOnly(), 'NOT_SUPPORTED')
    }

    // Check if Proofreader API exists (global Proofreader object)
    if (!('Proofreader' in self) || typeof Proofreader === 'undefined') {
      throw new ProofreaderError(ErrorMessages.Proofreader.notAvailable(), 'NOT_AVAILABLE')
    }

    // Check availability
    const availability = await Proofreader.availability()

    if (availability === 'unavailable') {
      throw new ProofreaderError(ErrorMessages.Proofreader.notSupported(), 'NOT_SUPPORTED')
    }

    // Create the proofreader instance using global Proofreader
    const proofreader = await Proofreader.create(options)

    return proofreader
  } catch (error) {
    // Handle known ProofreaderError
    if (isProofreaderError(error)) {
      reportError({
        error,
        context: { operation: 'createProofreader', options },
        severity: 'error',
        source: 'chrome-ai:proofreader',
      })
      throw error
    }

    // Handle AbortError
    if (isProofreaderAbortError(error)) {
      const abortError = new ProofreaderError(ErrorMessages.Proofreader.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'createProofreader', options },
        severity: 'info',
        source: 'chrome-ai:proofreader',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new ProofreaderError(
      ErrorMessages.Proofreader.initFailed('create'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createProofreader', options },
      severity: 'error',
      source: 'chrome-ai:proofreader',
    })
    throw wrappedError
  }
}

/**
 * Detect error type based on correction characteristics
 * @param correction - The correction object
 * @returns Error type classification
 */
const detectErrorType = (correction: Correction): 'grammar' | 'spelling' | 'punctuation' | 'style' => {
  if (correction.errorType) {
    return correction.errorType
  }

  const text = correction.originalText || ''
  const suggested = correction.suggestedText || ''

  // Punctuation errors typically involve single punctuation characters
  if (/^[.,;:!?'"()-]/.test(text) || /^[.,;:!?'"()-]/.test(suggested)) {
    return 'punctuation'
  }

  // Spelling errors typically involve single words with letter changes
  if (text.length < 15 && !text.includes(' ') && !suggested.includes(' ')) {
    return 'spelling'
  }

  // Style issues typically involve longer phrases or word choice
  if (text.split(' ').length > 3 || suggested.split(' ').length > 3) {
    return 'style'
  }

  // Default to grammar for other cases
  return 'grammar'
}

/**
 * Proofread text and return corrections
 * @param proofreader - The proofreader instance
 * @param input - The text to proofread
 * @returns Promise resolving to the corrected text and list of corrections
 * @throws ProofreaderError if proofreading fails
 */
export const proofreadText = async (
  proofreader: AIProofreader,
  input: string
): Promise<ProofreadResult> => {
  try {
    if (!input || input.trim().length === 0) {
      throw new ProofreaderError(ErrorMessages.Proofreader.emptyInput(), 'INVALID_INPUT')
    }

    const result = await proofreader.proofread(input)

    // Enhance corrections with error type detection if not provided
    const enhancedCorrections = result.corrections.map(correction => {
      if (!correction.errorType) {
        return {
          ...correction,
          errorType: detectErrorType(correction),
        }
      }
      return correction
    })

    return {
      ...result,
      corrections: enhancedCorrections,
    }
  } catch (error) {
    // Handle known ProofreaderError
    if (isProofreaderError(error)) {
      reportError({
        error,
        context: { operation: 'proofreadText', inputLength: input.length },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:proofreader',
      })
      throw error
    }

    // Handle AbortError
    if (isProofreaderAbortError(error)) {
      const abortError = new ProofreaderError(ErrorMessages.Proofreader.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'proofreadText', inputLength: input.length },
        severity: 'info',
        source: 'chrome-ai:proofreader',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new ProofreaderError(
      ErrorMessages.Proofreader.proofreadFailed(),
      'PROOFREAD_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'proofreadText', inputLength: input.length },
      severity: 'error',
      source: 'chrome-ai:proofreader',
    })
    throw wrappedError
  }
}

/**
 * Destroy a proofreader instance and free resources
 * @param proofreader - The proofreader instance to destroy
 */
export const destroyProofreader = (proofreader: AIProofreader): void => {
  try {
    proofreader.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroyProofreader' },
      severity: 'warning',
      source: 'chrome-ai:proofreader',
    })
  }
}

/**
 * High-level utility to proofread text with automatic instance management
 * Creates a proofreader, performs the proofreading, and cleans up automatically
 * @param input - The text to proofread
 * @param createOptions - Options for creating the proofreader
 * @returns Promise resolving to the proofread result
 */
export const proofreadWithAutoCleanup = async (
  input: string,
  createOptions?: AIProofreaderCreateOptions
): Promise<ProofreadResult> => {
  let proofreader: AIProofreader | null = null

  try {
    proofreader = await createProofreader(createOptions)
    const result = await proofreadText(proofreader, input)
    return result
  } finally {
    if (proofreader) {
      destroyProofreader(proofreader)
    }
  }
}
