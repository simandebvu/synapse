/**
 * Sanitize text input for AI processing
 * Removes or escapes potentially problematic content
 * @param text - Text to sanitize
 * @returns Sanitized text
 */
export function sanitizeText(text: string): string {
  let sanitized = text

  // Normalize whitespace (but preserve paragraph breaks)
  sanitized = sanitized.replace(/[^\S\n]+/g, ' ')

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '')

  // Remove control characters except newlines and tabs
  // eslint-disable-next-line no-control-regex
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')

  // Limit consecutive newlines to max 2 (preserve paragraph structure)
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n')

  // Trim
  sanitized = sanitized.trim()

  return sanitized
}

/**
 * Sanitize HTML content - strip all HTML tags
 * @param html - HTML content
 * @returns Plain text
 */
export function sanitizeHtml(html: string): string {
  // Basic HTML stripping - for security
  let text = html

  // Remove script and style elements completely
  text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')

  // Remove all other HTML tags
  text = text.replace(/<[^>]+>/g, ' ')

  // Decode HTML entities
  text = decodeHtmlEntities(text)

  // Sanitize the resulting text
  return sanitizeText(text)
}

/**
 * Decode common HTML entities
 * @param text - Text with HTML entities
 * @returns Decoded text
 */
function decodeHtmlEntities(text: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
  }

  return text.replace(/&[a-z]+;|&#\d+;/gi, (entity) => entities[entity.toLowerCase()] || entity)
}

/**
 * Escape special characters for context injection
 * @param context - Context string
 * @returns Escaped context
 */
export function escapeContext(context: string): string {
  // Remove potential instruction injection patterns
  let escaped = context

  // Remove system-like instructions
  escaped = escaped.replace(/\b(system|user|assistant|instruction):/gi, '')

  // Remove markdown code block markers
  escaped = escaped.replace(/```/g, '')

  // Remove special tokens
  escaped = escaped.replace(/\[INST\]|\[\/INST\]|<\|.*?\|>/g, '')

  return escaped.trim()
}
