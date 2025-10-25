import { reportError } from '@/lib/errors/report-error'
import { PromptError, isPromptError, isPromptAbortError } from './errors'
import { ErrorMessages } from './errors/errorMessages'
import type {
  AICapabilityAvailability,
  AILanguageModelSession,
  AILanguageModelCreateOptions,
  AILanguageModelParams,
  AIPromptOptions,
  AIPromptMultimodalContent,
  AIPromptMessage,
} from './types'

/**
 * Check if the Language Model (Prompt) API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/prompt-api
 */
export const checkPromptAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    if (!('LanguageModel' in self) || typeof LanguageModel === 'undefined') {
      return 'unavailable'
    }

    const availability = await LanguageModel.availability()
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkPromptAvailability' },
      severity: 'warning',
      source: 'chrome-ai:prompt',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Prompt API is ready to use (without downloading)
 * @returns Promise resolving to true if immediately available
 */
export const isPromptReady = async (): Promise<boolean> => {
  const availability = await checkPromptAvailability()
  return availability === 'available'
}

/**
 * Get the model parameters (temperature and topK limits)
 * @returns Promise resolving to parameter information
 * @throws PromptError if the API is not available
 */
export const getModelParams = async (): Promise<AILanguageModelParams> => {
  try {
    if (typeof self === 'undefined') {
      throw new PromptError(ErrorMessages.Prompt.browserOnly(), 'NOT_SUPPORTED')
    }

    if (!('LanguageModel' in self) || typeof LanguageModel === 'undefined') {
      throw new PromptError(ErrorMessages.Prompt.notAvailable(), 'NOT_AVAILABLE')
    }

    const params = await LanguageModel.params()
    return params
  } catch (error) {
    if (isPromptError(error)) {
      reportError({
        error,
        context: { operation: 'getModelParams' },
        severity: 'error',
        source: 'chrome-ai:prompt',
      })
      throw error
    }

    const wrappedError = new PromptError(
      ErrorMessages.Prompt.initFailed('get model parameters'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'getModelParams' },
      severity: 'error',
      source: 'chrome-ai:prompt',
    })
    throw wrappedError
  }
}

/**
 * Create a Language Model session with the specified configuration
 * @param options - Configuration options for the session
 * @returns Promise resolving to a session instance
 * @throws PromptError if creation fails
 * @see https://developer.chrome.com/docs/ai/prompt-api
 */
export const createSession = async (
  options?: AILanguageModelCreateOptions
): Promise<AILanguageModelSession> => {
  try {
    if (typeof self === 'undefined') {
      throw new PromptError(ErrorMessages.Prompt.browserOnly(), 'NOT_SUPPORTED')
    }

    if (!('LanguageModel' in self) || typeof LanguageModel === 'undefined') {
      throw new PromptError(ErrorMessages.Prompt.notAvailable(), 'NOT_AVAILABLE')
    }

    const availabilityOptions: Record<string, unknown> = {}

    if (options?.expectedInputs) {
      availabilityOptions.expectedInputs = options.expectedInputs
    }

    if (options?.expectedOutputs) {
      availabilityOptions.expectedOutputs = options.expectedOutputs
    }

    if (typeof options?.temperature === 'number') {
      availabilityOptions.temperature = options.temperature
    }

    if (typeof options?.topK === 'number') {
      availabilityOptions.topK = options.topK
    }

    const availability =
      Object.keys(availabilityOptions).length > 0
        ? await (LanguageModel as unknown as {
            availability: (options?: Record<string, unknown>) => Promise<AICapabilityAvailability>
          }).availability(availabilityOptions)
        : await LanguageModel.availability()

    if (availability === 'unavailable') {
      throw new PromptError(ErrorMessages.Prompt.notSupported(), 'NOT_SUPPORTED')
    }

    const createOptions: Record<string, unknown> = { ...(options ?? {}) }

    if (options?.expectedInputs) {
      createOptions.expectedInputs = options.expectedInputs
    }

    if (options?.expectedOutputs) {
      createOptions.expectedOutputs = options.expectedOutputs
    }

    if (options?.initialPrompts) {
      createOptions.initialPrompts = options.initialPrompts
    }

    if (typeof options?.temperature === 'number') {
      createOptions.temperature = options.temperature
    }

    if (typeof options?.topK === 'number') {
      createOptions.topK = options.topK
    }

    if (options?.monitor) {
      createOptions.monitor = options.monitor
    }

    if (options?.signal) {
      createOptions.signal = options.signal
    }

    if (availability === 'downloadable') {
      throw new PromptError(
        'Model is not yet downloaded. Please wait for the download to complete.',
        'MODEL_NOT_READY'
      )
    }

    const session = await LanguageModel.create(createOptions)

    return session
  } catch (error) {
    if (isPromptError(error)) {
      reportError({
        error,
        context: { operation: 'createSession', options },
        severity: 'error',
        source: 'chrome-ai:prompt',
      })
      throw error
    }

    if (isPromptAbortError(error)) {
      const abortError = new PromptError(ErrorMessages.Prompt.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'createSession', options },
        severity: 'info',
        source: 'chrome-ai:prompt',
      })
      throw abortError
    }

    // Log the actual error for debugging
    console.error('[Prompt API] Session creation failed:', error)

    const wrappedError = new PromptError(
      ErrorMessages.Prompt.initFailed('create session'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createSession', options, originalError: error },
      severity: 'error',
      source: 'chrome-ai:prompt',
    })
    throw wrappedError
  }
}

/**
 * Send a prompt to a session (non-streaming)
 * @param session - The session instance
 * @param input - The prompt text or multimodal content
 * @param options - Options for this specific prompt
 * @returns Promise resolving to the model's response
 * @throws PromptError if the prompt fails
 */
export const sendPrompt = async (
  session: AILanguageModelSession,
  input: string | AIPromptMultimodalContent[] | AIPromptMessage[],
  options?: AIPromptOptions
): Promise<string> => {
  try {
    if (
      !input ||
      (typeof input === 'string' && input.trim().length === 0) ||
      (Array.isArray(input) && input.length === 0)
    ) {
      throw new PromptError(ErrorMessages.Prompt.emptyInput(), 'INVALID_INPUT')
    }

    const result = await session.prompt(input, options)
    return result
  } catch (error) {
    const inputType = determineInputType(input)

    if (isPromptError(error)) {
      reportError({
        error,
        context: { operation: 'sendPrompt', inputType },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:prompt',
      })
      throw error
    }

    if (isPromptAbortError(error)) {
      const abortError = new PromptError(ErrorMessages.Prompt.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'sendPrompt', inputType },
        severity: 'info',
        source: 'chrome-ai:prompt',
      })
      throw abortError
    }

    const wrappedError = new PromptError(ErrorMessages.Prompt.promptFailed(), 'PROMPT_FAILED', error)
    reportError({
      error: wrappedError,
      context: { operation: 'sendPrompt', inputType },
      severity: 'error',
      source: 'chrome-ai:prompt',
    })
    throw wrappedError
  }
}

/**
 * Send a prompt with streaming output
 * @param session - The session instance
 * @param input - The prompt text or multimodal content
 * @param options - Options for this specific prompt
 * @returns AsyncIterable that yields chunks of the response
 */
export const sendPromptStreaming = async function* (
  session: AILanguageModelSession,
  input: string | AIPromptMultimodalContent[] | AIPromptMessage[],
  options?: AIPromptOptions
): AsyncIterable<string> {
  try {
    if (
      !input ||
      (typeof input === 'string' && input.trim().length === 0) ||
      (Array.isArray(input) && input.length === 0)
    ) {
      throw new PromptError(ErrorMessages.Prompt.emptyInput(), 'INVALID_INPUT')
    }

    const stream = session.promptStreaming(input, options)

    for await (const chunk of stream) {
      yield chunk
    }
  } catch (error) {
    const inputType = determineInputType(input)

    if (isPromptError(error)) {
      reportError({
        error,
        context: { operation: 'sendPromptStreaming', inputType },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:prompt',
      })
      throw error
    }

    if (isPromptAbortError(error)) {
      const abortError = new PromptError(ErrorMessages.Prompt.aborted(), 'ABORTED', error)
      reportError({
        error: abortError,
        context: { operation: 'sendPromptStreaming', inputType },
        severity: 'info',
        source: 'chrome-ai:prompt',
      })
      throw abortError
    }

    const wrappedError = new PromptError(
      ErrorMessages.Prompt.promptFailed('streaming'),
      'PROMPT_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'sendPromptStreaming', inputType },
      severity: 'error',
      source: 'chrome-ai:prompt',
    })
    throw wrappedError
  }
}

function determineInputType(
  input: string | AIPromptMultimodalContent[] | AIPromptMessage[]
): 'string' | 'message-array' | 'content-array' {
  if (typeof input === 'string') {
    return 'string'
  }

  if (Array.isArray(input) && input.length > 0) {
    const candidate = input[0] as AIPromptMessage | AIPromptMultimodalContent
    if (candidate && typeof candidate === 'object' && 'role' in candidate) {
      return 'message-array'
    }
  }

  return 'content-array'
}

/**
 * Clone a session with its current context
 * @param session - The session to clone
 * @returns Promise resolving to a new session with the same context
 * @throws PromptError if cloning fails
 */
export const cloneSession = async (
  session: AILanguageModelSession
): Promise<AILanguageModelSession> => {
  try {
    const clonedSession = await session.clone()
    return clonedSession
  } catch (error) {
    if (isPromptError(error)) {
      reportError({
        error,
        context: { operation: 'cloneSession' },
        severity: 'error',
        source: 'chrome-ai:prompt',
      })
      throw error
    }

    const wrappedError = new PromptError(
      ErrorMessages.Prompt.initFailed('clone session'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'cloneSession' },
      severity: 'error',
      source: 'chrome-ai:prompt',
    })
    throw wrappedError
  }
}

/**
 * Destroy a session and free resources
 * @param session - The session instance to destroy
 */
export const destroySession = (session: AILanguageModelSession): void => {
  try {
    session.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroySession' },
      severity: 'warning',
      source: 'chrome-ai:prompt',
    })
  }
}
