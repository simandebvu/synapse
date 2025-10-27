import { reportError } from '@/lib/errors/report-error'
import { WriterError, isWriterError, isWriterAbortError } from './errors'
import { ErrorMessages } from './errors/errorMessages'
import type {
  AICapabilityAvailability,
  AIWriter,
  AIWriterCreateOptions,
  AIWriteOptions,
} from './types'

/**
 * Check if the Writer API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/writer-api
 */
export const checkWriterAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    // Check if we're in a browser environment
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    // Check if Writer API exists (global Writer object)
    if (!('Writer' in self) || typeof Writer === 'undefined') {
      return 'unavailable'
    }

    // Check the availability status
    const availability = await Writer.availability()
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkWriterAvailability' },
      severity: 'warning',
      source: 'chrome-ai:writer',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Writer API is ready to use (without downloading)
 * @returns Promise resolving to true if immediately available
 */
export const isWriterReady = async (): Promise<boolean> => {
  const availability = await checkWriterAvailability()
  return availability === 'available'
}

/**
 * Create a Writer instance with the specified configuration
 * @param options - Configuration options for the writer
 * @returns Promise resolving to a Writer instance
 * @throws WriterError if creation fails
 * @see https://developer.chrome.com/docs/ai/writer-api
 */
export const createWriter = async (
  options?: AIWriterCreateOptions
): Promise<AIWriter> => {
  try {
    // Check if browser environment
    if (typeof self === 'undefined') {
      throw new WriterError(ErrorMessages.Writer.browserOnly(), 'NOT_SUPPORTED')
    }

    // Check if Writer API exists (global Writer object)
    if (!('Writer' in self) || typeof Writer === 'undefined') {
      throw new WriterError(ErrorMessages.Writer.notAvailable(), 'NOT_AVAILABLE')
    }

    // Check availability
    const availability = await Writer.availability()

    if (availability === 'unavailable') {
      throw new WriterError(ErrorMessages.Writer.notSupported(), 'NOT_SUPPORTED')
    }

    // Create the writer instance using global Writer
    const writer = await Writer.create(options)

    return writer
  } catch (error) {
    // Handle known WriterError
    if (isWriterError(error)) {
      reportError({
        error,
        context: { operation: 'createWriter', options },
        severity: 'error',
        source: 'chrome-ai:writer',
      })
      throw error
    }

    // Handle AbortError
    if (isWriterAbortError(error)) {
      const abortError = new WriterError(ErrorMessages.Writer.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'createWriter', options },
        severity: 'info',
        source: 'chrome-ai:writer',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new WriterError(
      ErrorMessages.Writer.initFailed('create'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createWriter', options },
      severity: 'error',
      source: 'chrome-ai:writer',
    })
    throw wrappedError
  }
}

/**
 * Generate text using a writer instance (non-streaming)
 * @param writer - The writer instance
 * @param input - The prompt or text to expand/generate from
 * @param options - Options for this write operation
 * @returns Promise resolving to the generated text
 * @throws WriterError if generation fails
 */
export const writeText = async (
  writer: AIWriter,
  input: string,
  options?: AIWriteOptions
): Promise<string> => {
  try {
    if (!input || input.trim().length === 0) {
      throw new WriterError(ErrorMessages.Writer.emptyInput(), 'INVALID_INPUT')
    }

    const result = await writer.write(input, options)
    return result
  } catch (error) {
    // Handle known WriterError
    if (isWriterError(error)) {
      reportError({
        error,
        context: { operation: 'writeText', inputLength: input.length, options },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:writer',
      })
      throw error
    }

    // Handle AbortError
    if (isWriterAbortError(error)) {
      const abortError = new WriterError(ErrorMessages.Writer.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'writeText', inputLength: input.length, options },
        severity: 'info',
        source: 'chrome-ai:writer',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new WriterError(
      ErrorMessages.Writer.writeFailed(),
      'WRITE_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'writeText', inputLength: input.length, options },
      severity: 'error',
      source: 'chrome-ai:writer',
    })
    throw wrappedError
  }
}

/**
 * Generate text using streaming output
 * @param writer - The writer instance
 * @param input - The prompt or text to expand/generate from
 * @param options - Options for this write operation
 * @returns AsyncIterable that yields chunks of generated text
 */
export const writeTextStreaming = async function* (
  writer: AIWriter,
  input: string,
  options?: AIWriteOptions
): AsyncIterable<string> {
  try {
    if (!input || input.trim().length === 0) {
      throw new WriterError(ErrorMessages.Writer.emptyInput(), 'INVALID_INPUT')
    }

    const stream = writer.writeStreaming(input, options)

    for await (const chunk of stream) {
      yield chunk
    }
  } catch (error) {
    // Handle known WriterError
    if (isWriterError(error)) {
      reportError({
        error,
        context: { operation: 'writeTextStreaming', inputLength: input.length, options },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:writer',
      })
      throw error
    }

    // Handle AbortError
    if (isWriterAbortError(error)) {
      const abortError = new WriterError(ErrorMessages.Writer.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'writeTextStreaming', inputLength: input.length, options },
        severity: 'info',
        source: 'chrome-ai:writer',
      })
      throw abortError
    }

    // Handle other errors
    const wrappedError = new WriterError(
      ErrorMessages.Writer.writeFailed('streaming'),
      'WRITE_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'writeTextStreaming', inputLength: input.length, options },
      severity: 'error',
      source: 'chrome-ai:writer',
    })
    throw wrappedError
  }
}

/**
 * Destroy a writer instance and free resources
 * @param writer - The writer instance to destroy
 */
export const destroyWriter = (writer: AIWriter): void => {
  try {
    writer.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroyWriter' },
      severity: 'warning',
      source: 'chrome-ai:writer',
    })
  }
}

/**
 * High-level utility to generate text with automatic instance management
 * Creates a writer, performs the generation, and cleans up automatically
 * @param input - The prompt or text to expand/generate from
 * @param createOptions - Options for creating the writer
 * @param writeOptions - Options for the write operation
 * @returns Promise resolving to the generated text
 */
export const writeWithAutoCleanup = async (
  input: string,
  createOptions?: AIWriterCreateOptions,
  writeOptions?: AIWriteOptions
): Promise<string> => {
  let writer: AIWriter | null = null

  try {
    writer = await createWriter(createOptions)
    const result = await writeText(writer, input, writeOptions)
    return result
  } finally {
    if (writer) {
      destroyWriter(writer)
    }
  }
}
