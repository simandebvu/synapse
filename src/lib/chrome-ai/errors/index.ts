// Rewriter Errors
export { RewriterError } from './RewriterError.js'
export {
  isRewriterError,
  hasErrorCode,
  isRetryableError,
  isAbortError,
  getErrorMessage,
  toRewriterError,
} from './errorGuards'

// Translator Errors
export { TranslatorError } from './TranslatorError.js'
export {
  isTranslatorError,
  hasTranslatorErrorCode,
  isRetryableTranslatorError,
  isAbortError as isTranslatorAbortError,
} from './translatorErrorGuards'

// Prompt Errors
export { PromptError } from './PromptError.js'
export {
  isPromptError,
  isRetryablePromptError,
  isPromptAbortError,
} from './promptErrorGuards'

// Writer Errors
export { WriterError } from './WriterError.js'
export {
  isWriterError,
  hasWriterErrorCode,
  isRetryableWriterError,
  isWriterAbortError,
  getWriterErrorMessage,
  toWriterError,
} from './writerErrorGuards'

// Proofreader Errors
export { ProofreaderError } from './ProofreaderError.js'
export {
  isProofreaderError,
  hasProofreaderErrorCode,
  isRetryableProofreaderError,
  isProofreaderAbortError,
  getProofreaderErrorMessage,
  toProofreaderError,
} from './proofreaderErrorGuards'

// Error Messages Utilities
export { ErrorMessages, getSetupInstructions } from './errorMessages'
