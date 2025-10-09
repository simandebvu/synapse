import { reportError } from '@/lib/errors/report-error'
import { RewriterError, isRewriterError, isAbortError } from './errors'
import type {
  AICapabilityAvailability,
  AIRewriter,
  AIRewriterCreateOptions,
  AIRewriteOptions,
} from './types'

/**
 * Check if the Rewriter API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/rewriter-api
 */
export const checkRewriterAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    // Check if we're in a browser environment
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    // Check if Rewriter API exists (global Rewriter object)
    if (!('Rewriter' in self) || typeof Rewriter === 'undefined') {
      return 'unavailable'
    }

    // Check the availability status
    const availability = await Rewriter.availability()
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkRewriterAvailability' },
      severity: 'warning',
      source: 'chrome-ai:rewriter',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Rewriter API is ready to use (without downloading)
 * @returns Promise resolving to true if immediately available
 */
export const isRewriterReady = async (): Promise<boolean> => {
  const availability = await checkRewriterAvailability()
  return availability === 'available'
}

/**
 * Create a Rewriter instance with the specified configuration
 * @param options - Configuration options for the rewriter
 * @returns Promise resolving to a Rewriter instance
 * @throws RewriterError if creation fails
 * @see https://developer.chrome.com/docs/ai/rewriter-api
 */
export const createRewriter = async (
  options?: AIRewriterCreateOptions
): Promise<AIRewriter> => {
  try {
    // Check if browser environment
    if (typeof self === 'undefined') {
      throw new RewriterError(
        'Rewriter API is only available in browser environment',
        'NOT_SUPPORTED'
      )
    }

    // Check if Rewriter API exists (global Rewriter object)
    if (!('Rewriter' in self) || typeof Rewriter === 'undefined') {
      throw new RewriterError(
        'Rewriter API is not available in this browser. ' +
          'Ensure you are using Chrome 137+ with the appropriate flags enabled. ' +
          'Check chrome://flags for "rewriter-api" and related flags.',
        'NOT_AVAILABLE'
      )
    }

    // Check availability
    const availability = await Rewriter.availability()

    if (availability === 'unavailable') {
      throw new RewriterError(
        'Rewriter API is not supported on this device. ' +
          'Make sure you meet the system requirements (Chrome 137+, sufficient RAM/VRAM).',
        'NOT_SUPPORTED'
      )
    }

    // Create the rewriter instance using global Rewriter
    const rewriter = await Rewriter.create(options)

    return rewriter
  } catch (error) {
    // Handle known RewriterError
    if (isRewriterError(error)) {
      reportError({
        error,
        context: { operation: 'createRewriter', options },
        severity: 'error',
        source: 'chrome-ai:rewriter',
      })
      throw error
    }

    // Handle AbortError
    if (isAbortError(error)) {
      const abortError = new RewriterError('Rewriter creation was aborted', 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'createRewriter', options },
        severity: 'info',
        source: 'chrome-ai:rewriter',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new RewriterError(
      'Failed to create rewriter instance',
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createRewriter', options },
      severity: 'error',
      source: 'chrome-ai:rewriter',
    })
    throw wrappedError
  }
}

/**
 * Rewrite text using a rewriter instance (non-streaming)
 * @param rewriter - The rewriter instance
 * @param input - The text to rewrite
 * @param options - Options for this rewrite operation
 * @returns Promise resolving to the rewritten text
 * @throws RewriterError if rewriting fails
 */
export const rewriteText = async (
  rewriter: AIRewriter,
  input: string,
  options?: AIRewriteOptions
): Promise<string> => {
  try {
    if (!input || input.trim().length === 0) {
      throw new RewriterError('Input text cannot be empty', 'INVALID_INPUT')
    }

    const result = await rewriter.rewrite(input, options)
    return result
  } catch (error) {
    // Handle known RewriterError
    if (isRewriterError(error)) {
      reportError({
        error,
        context: { operation: 'rewriteText', inputLength: input.length, options },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:rewriter',
      })
      throw error
    }

    // Handle AbortError
    if (isAbortError(error)) {
      const abortError = new RewriterError('Rewrite operation was aborted', 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'rewriteText', inputLength: input.length, options },
        severity: 'info',
        source: 'chrome-ai:rewriter',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new RewriterError('Failed to rewrite text', 'REWRITE_FAILED', error)
    reportError({
      error: wrappedError,
      context: { operation: 'rewriteText', inputLength: input.length, options },
      severity: 'error',
      source: 'chrome-ai:rewriter',
    })
    throw wrappedError
  }
}

/**
 * Rewrite text using streaming output
 * @param rewriter - The rewriter instance
 * @param input - The text to rewrite
 * @param options - Options for this rewrite operation
 * @returns AsyncIterable that yields chunks of rewritten text
 */
export const rewriteTextStreaming = async function* (
  rewriter: AIRewriter,
  input: string,
  options?: AIRewriteOptions
): AsyncIterable<string> {
  try {
    if (!input || input.trim().length === 0) {
      throw new RewriterError('Input text cannot be empty', 'INVALID_INPUT')
    }

    const stream = rewriter.rewriteStreaming(input, options)

    for await (const chunk of stream) {
      yield chunk
    }
  } catch (error) {
    // Handle known RewriterError
    if (isRewriterError(error)) {
      reportError({
        error,
        context: { operation: 'rewriteTextStreaming', inputLength: input.length, options },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:rewriter',
      })
      throw error
    }

    // Handle AbortError
    if (isAbortError(error)) {
      const abortError = new RewriterError(
        'Streaming rewrite operation was aborted',
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'rewriteTextStreaming', inputLength: input.length, options },
        severity: 'info',
        source: 'chrome-ai:rewriter',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new RewriterError(
      'Failed to stream rewrite text',
      'REWRITE_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'rewriteTextStreaming', inputLength: input.length, options },
      severity: 'error',
      source: 'chrome-ai:rewriter',
    })
    throw wrappedError
  }
}

/**
 * Destroy a rewriter instance and free resources
 * @param rewriter - The rewriter instance to destroy
 */
export const destroyRewriter = (rewriter: AIRewriter): void => {
  try {
    rewriter.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroyRewriter' },
      severity: 'warning',
      source: 'chrome-ai:rewriter',
    })
  }
}

/**
 * High-level utility to rewrite text with automatic instance management
 * Creates a rewriter, performs the rewrite, and cleans up automatically
 * @param input - The text to rewrite
 * @param createOptions - Options for creating the rewriter
 * @param rewriteOptions - Options for the rewrite operation
 * @returns Promise resolving to the rewritten text
 */
export const rewriteWithAutoCleanup = async (
  input: string,
  createOptions?: AIRewriterCreateOptions,
  rewriteOptions?: AIRewriteOptions
): Promise<string> => {
  let rewriter: AIRewriter | null = null

  try {
    rewriter = await createRewriter(createOptions)
    const result = await rewriteText(rewriter, input, rewriteOptions)
    return result
  } finally {
    if (rewriter) {
      destroyRewriter(rewriter)
    }
  }
}
