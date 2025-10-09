import { RewriterError } from '../errors'
import { CONTENT_LIMITS } from '../constants'

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean
  error?: RewriterError
  warnings?: string[]
}

/**
 * Validate text input for rewriting
 * @param input - Text to validate
 * @returns Validation result
 */
export function validateTextInput(input: string): ValidationResult {
  const warnings: string[] = []

  // Check for empty input
  if (!input || typeof input !== 'string') {
    return {
      valid: false,
      error: new RewriterError('Input must be a non-empty string', 'INVALID_INPUT'),
    }
  }

  const trimmed = input.trim()

  // Check for empty trimmed input
  if (trimmed.length === 0) {
    return {
      valid: false,
      error: new RewriterError('Input text cannot be empty or only whitespace', 'INVALID_INPUT'),
    }
  }

  // Check maximum length
  if (trimmed.length > CONTENT_LIMITS.maxCharacters) {
    return {
      valid: false,
      error: new RewriterError(
        `Input text exceeds maximum length of ${CONTENT_LIMITS.maxCharacters} characters (got ${trimmed.length})`,
        'INVALID_INPUT'
      ),
    }
  }

  // Warning for long content
  if (trimmed.length > CONTENT_LIMITS.warningThreshold) {
    warnings.push(
      `Input text is long (${trimmed.length} characters). Processing may take longer than usual.`
    )
  }

  // Check for potentially problematic content
  if (containsSuspiciousPatterns(trimmed)) {
    warnings.push('Input contains patterns that might affect AI processing quality.')
  }

  return {
    valid: true,
    warnings: warnings.length > 0 ? warnings : undefined,
  }
}

/**
 * Check for suspicious patterns that might indicate injection attempts
 * @param text - Text to check
 * @returns True if suspicious patterns found
 */
function containsSuspiciousPatterns(text: string): boolean {
  const suspiciousPatterns = [
    /ignore\s+(previous|above|all)\s+instructions?/i,
    /system:\s*you\s+are/i,
    /\[INST\]/i,
    /\{system\}/i,
    /<\|im_start\|>/i,
  ]

  return suspiciousPatterns.some((pattern) => pattern.test(text))
}

/**
 * Validate context strings
 * @param context - Context to validate
 * @returns Validation result
 */
export function validateContext(context?: string): ValidationResult {
  if (!context) {
    return { valid: true }
  }

  if (typeof context !== 'string') {
    return {
      valid: false,
      error: new RewriterError('Context must be a string', 'INVALID_INPUT'),
    }
  }

  // Context should be reasonable length
  if (context.length > 1000) {
    return {
      valid: false,
      error: new RewriterError(
        'Context is too long (max 1000 characters)',
        'INVALID_INPUT'
      ),
    }
  }

  const warnings: string[] = []
  if (containsSuspiciousPatterns(context)) {
    warnings.push('Context contains suspicious patterns.')
  }

  return {
    valid: true,
    warnings: warnings.length > 0 ? warnings : undefined,
  }
}
