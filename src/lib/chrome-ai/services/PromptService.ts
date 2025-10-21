import { reportError } from '@/lib/errors/report-error'
import { PromptError } from '../errors'
import {
  createSession,
  sendPrompt,
  sendPromptStreaming,
  cloneSession,
  destroySession,
  getModelParams,
} from '../prompt'
import { validateTextInput } from '../utils/validator'
import { sanitizeText } from '../utils/sanitizer'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import type {
  AILanguageModelSession,
  AILanguageModelCreateOptions,
  AIPromptMessage,
  AIPromptMultimodalContent,
  AIPromptOptions,
  AILanguageModelParams,
  AIModelDownloadProgress,
  AIExpectedInput,
  AIExpectedOutput,
} from '../types'

export interface PromptServiceConfig {
  /**
   * Enable automatic retry on failures
   * @default true
   */
  enableRetry?: boolean

  /**
   * Retry configuration
   */
  retryOptions?: RetryOptions

  /**
   * Enable input validation and sanitization
   * @default true
   */
  enableValidation?: boolean

  /**
   * Initial prompts (system messages, examples)
   */
  initialPrompts?: AIPromptMessage[]

  /**
   * Temperature parameter (0.0 - 2.0, default: 1.0)
   * Controls randomness in responses
   */
  temperature?: number

  /**
   * Top-K parameter (1 - 128, default: 3)
   * Controls diversity of token selection
   */
  topK?: number

  /**
   * Monitor download progress when model needs to be downloaded
   * Callback receives download progress updates
   */
  monitor?: (progress: AIModelDownloadProgress) => void

  /**
   * Expected input modalities and languages for the session
   */
  expectedInputs?: AIExpectedInput[]

  /**
   * Expected output configuration (language/schema)
   */
  expectedOutputs?: AIExpectedOutput
}

export interface PromptInput {
  /**
   * The prompt text or multimodal content
   */
  input: string | AIPromptMultimodalContent[]

  /**
   * Additional options for this prompt
   */
  options?: AIPromptOptions
}

/**
 * High-level service for Chrome Prompt API (Language Model)
 * Provides conversation management, validation, and retry logic
 *
 * @example
 * ```typescript
 * const service = new PromptService({
 *   enableRetry: true,
 *   enableValidation: true,
 *   temperature: 0.7,
 *   initialPrompts: [
 *     { role: 'system', content: 'You are a helpful assistant.' }
 *   ]
 * })
 *
 * await service.initialize()
 *
 * // Send a simple prompt
 * const response = await service.prompt('What is TypeScript?')
 *
 * // Send a streaming prompt
 * for await (const chunk of service.promptStream('Tell me a story')) {
 *   console.log(chunk)
 * }
 *
 * service.destroy()
 * ```
 */
export class PromptService {
  private config: Required<
    Omit<
      PromptServiceConfig,
      'initialPrompts' | 'temperature' | 'topK' | 'monitor' | 'expectedInputs' | 'expectedOutputs'
    >
  >
  private session: AILanguageModelSession | null = null
  private isInitialized = false
  private conversationHistory: AIPromptMessage[] = []
  private sessionConfig: Pick<
    PromptServiceConfig,
    'initialPrompts' | 'temperature' | 'topK' | 'monitor' | 'expectedInputs' | 'expectedOutputs'
  >

  constructor(config: PromptServiceConfig = {}) {
    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions: config.retryOptions ?? {},
      enableValidation: config.enableValidation ?? true,
    }

    this.sessionConfig = {
      initialPrompts: config.initialPrompts,
      temperature: config.temperature,
      topK: config.topK,
      monitor: config.monitor,
      expectedInputs: config.expectedInputs,
      expectedOutputs: config.expectedOutputs,
    }
  }

  /**
   * Initialize the Prompt service and create a session
   */
  async initialize(): Promise<void> {
    if (this.session) {
      return
    }

    try {
      const options: AILanguageModelCreateOptions = {
        initialPrompts: this.sessionConfig.initialPrompts,
        temperature: this.sessionConfig.temperature,
        topK: this.sessionConfig.topK,
        expectedInputs: this.sessionConfig.expectedInputs,
        expectedOutputs: this.sessionConfig.expectedOutputs,
      }

      // Add monitor if provided
      if (this.sessionConfig.monitor) {
        options.monitor = this.sessionConfig.monitor
      }

      if (this.config.enableRetry) {
        this.session = await withRetry(() => createSession(options), this.config.retryOptions)
      } else {
        this.session = await createSession(options)
      }

      this.isInitialized = true

      // Store initial prompts in conversation history
      if (this.sessionConfig.initialPrompts) {
        this.conversationHistory = [...this.sessionConfig.initialPrompts]
      }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'initialize' },
        severity: 'error',
        source: 'chrome-ai:prompt-service',
      })
      throw error
    }
  }

  /**
   * Get model parameters (temperature and topK limits)
   * @returns Model parameters
   */
  async getParams(): Promise<AILanguageModelParams> {
    try {
      if (this.config.enableRetry) {
        return await withRetry(() => getModelParams(), this.config.retryOptions)
      } else {
        return await getModelParams()
      }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'getParams' },
        severity: 'error',
        source: 'chrome-ai:prompt-service',
      })
      throw error
    }
  }

  /**
   * Send a prompt and get a response (non-streaming)
   * @param input - The prompt text or multimodal content
   * @param options - Options for this specific prompt
   * @returns The model's response
   */
  async prompt(
    input: string | AIPromptMultimodalContent[],
    options?: AIPromptOptions
  ): Promise<string> {
    if (!this.session) {
      throw new PromptError(
        'Service not initialized. Call initialize() first.',
        'INITIALIZATION_FAILED'
      )
    }

    // Validate and sanitize text input
    if (typeof input === 'string') {
      if (this.config.enableValidation) {
        const validation = validateTextInput(input)
        if (!validation.valid) {
          throw validation.error
        }
        input = sanitizeText(input)
      }
    }

    try {
      let result: string

      if (this.config.enableRetry) {
        result = await withRetry(
          () => sendPrompt(this.session!, input, options),
          this.config.retryOptions
        )
      } else {
        result = await sendPrompt(this.session, input, options)
      }

      // Update conversation history
      this.conversationHistory.push({
        role: 'user',
        content: typeof input === 'string' ? input : input,
      })
      this.conversationHistory.push({
        role: 'assistant',
        content: result,
      })

      return result
    } catch (error) {
      reportError({
        error,
        context: { operation: 'prompt', inputType: typeof input },
        severity: 'error',
        source: 'chrome-ai:prompt-service',
      })
      throw error
    }
  }

  /**
   * Send a prompt with streaming output
   * @param input - The prompt text or multimodal content
   * @param options - Options for this specific prompt
   * @returns AsyncIterable that yields chunks of the response
   */
  async *promptStream(
    input: string | AIPromptMultimodalContent[],
    options?: AIPromptOptions
  ): AsyncIterable<string> {
    if (!this.session) {
      throw new PromptError(
        'Service not initialized. Call initialize() first.',
        'INITIALIZATION_FAILED'
      )
    }

    // Validate and sanitize text input
    if (typeof input === 'string') {
      if (this.config.enableValidation) {
        const validation = validateTextInput(input)
        if (!validation.valid) {
          throw validation.error
        }
        input = sanitizeText(input)
      }
    }

    try {
      const stream = sendPromptStreaming(this.session, input, options)

      let fullResponse = ''
      for await (const chunk of stream) {
        fullResponse += chunk
        yield chunk
      }

      // Update conversation history after streaming completes
      this.conversationHistory.push({
        role: 'user',
        content: typeof input === 'string' ? input : input,
      })
      this.conversationHistory.push({
        role: 'assistant',
        content: fullResponse,
      })
    } catch (error) {
      reportError({
        error,
        context: { operation: 'promptStream', inputType: typeof input },
        severity: 'error',
        source: 'chrome-ai:prompt-service',
      })
      throw error
    }
  }

  /**
   * Append a message to the session context
   * @param message - The message to append
   */
  appendMessage(message: AIPromptMessage): void {
    if (!this.session) {
      throw new PromptError(
        'Service not initialized. Call initialize() first.',
        'INITIALIZATION_FAILED'
      )
    }

    this.session.append(message)
    this.conversationHistory.push(message)
  }

  /**
   * Clone the current session with its context
   * @returns A new PromptService with the cloned session
   */
  async clone(): Promise<PromptService> {
    if (!this.session) {
      throw new PromptError(
        'Service not initialized. Cannot clone uninitialized session.',
        'INITIALIZATION_FAILED'
      )
    }

    try {
      const clonedSession = await cloneSession(this.session)

      // Create a new service instance with the cloned session
      const clonedService = new PromptService({
        enableRetry: this.config.enableRetry,
        retryOptions: this.config.retryOptions,
        enableValidation: this.config.enableValidation,
        initialPrompts: this.sessionConfig.initialPrompts,
        temperature: this.sessionConfig.temperature,
        topK: this.sessionConfig.topK,
        monitor: this.sessionConfig.monitor,
        expectedInputs: this.sessionConfig.expectedInputs,
        expectedOutputs: this.sessionConfig.expectedOutputs,
      })
      clonedService.session = clonedSession
      clonedService.isInitialized = true
      clonedService.conversationHistory = [...this.conversationHistory]

      return clonedService
    } catch (error) {
      reportError({
        error,
        context: { operation: 'clone' },
        severity: 'error',
        source: 'chrome-ai:prompt-service',
      })
      throw error
    }
  }

  /**
   * Get the current conversation history
   * @returns Array of messages in the conversation
   */
  getConversationHistory(): AIPromptMessage[] {
    return [...this.conversationHistory]
  }

  /**
   * Clear the conversation history
   * Note: This only clears the local history, not the session's context
   */
  clearHistory(): void {
    this.conversationHistory = []
  }

  /**
   * Check if the service is initialized
   */
  isServiceInitialized(): boolean {
    return this.isInitialized && this.session !== null
  }

  /**
   * Destroy the service and free resources
   */
  destroy(): void {
    if (this.session) {
      destroySession(this.session)
      this.session = null
    }

    this.isInitialized = false
    this.conversationHistory = []
  }
}
