import { ContentExtractionError } from './types'
import type { URLValidationResult } from './types'

/**
 * List of blocked hostnames for security (localhost, internal IPs, etc.)
 */
const BLOCKED_HOSTNAMES = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
]

/**
 * Check if hostname is a private/internal IP address
 */
function isPrivateIP(hostname: string): boolean {
  // IPv4 private ranges
  const privateIPv4Patterns = [
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^169\.254\./, // Link-local
  ]

  // Check against patterns
  if (privateIPv4Patterns.some((pattern) => pattern.test(hostname))) {
    return true
  }

  // Check for IPv6 private addresses (simplified)
  if (hostname.startsWith('fc') || hostname.startsWith('fd')) {
    return true
  }

  return false
}

/**
 * Validate URL format and security constraints
 * @param url - URL string to validate
 * @returns Validation result with normalized URL if valid
 */
export function validateURL(url: string): URLValidationResult {
  // Check for empty/whitespace
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return {
      valid: false,
      error: new ContentExtractionError('URL cannot be empty', 'INVALID_URL'),
    }
  }

  const trimmedURL = url.trim()

  // Try to parse the URL
  let parsedURL: URL
  try {
    parsedURL = new URL(trimmedURL)
  } catch {
    return {
      valid: false,
      error: new ContentExtractionError(
        'Invalid URL format. Please enter a valid URL (e.g., https://example.com)',
        'INVALID_URL'
      ),
    }
  }

  // Only allow HTTP and HTTPS protocols
  if (parsedURL.protocol !== 'http:' && parsedURL.protocol !== 'https:') {
    return {
      valid: false,
      error: new ContentExtractionError(
        `Unsupported protocol: ${parsedURL.protocol}. Only HTTP and HTTPS are allowed.`,
        'INVALID_URL'
      ),
    }
  }

  // Check for blocked hostnames
  const hostname = parsedURL.hostname.toLowerCase()
  if (BLOCKED_HOSTNAMES.includes(hostname)) {
    return {
      valid: false,
      error: new ContentExtractionError(
        'Cannot fetch content from localhost or loopback addresses',
        'SECURITY_ERROR'
      ),
    }
  }

  // Check for private IP addresses
  if (isPrivateIP(hostname)) {
    return {
      valid: false,
      error: new ContentExtractionError(
        'Cannot fetch content from private IP addresses',
        'SECURITY_ERROR'
      ),
    }
  }

  // Check for obvious non-webpage URLs (images, videos, etc.)
  const pathname = parsedURL.pathname.toLowerCase()
  const unsupportedExtensions = [
    '.jpg',
    '.jpeg',
    '.png',
    '.gif',
    '.webp',
    '.svg',
    '.mp4',
    '.avi',
    '.mov',
    '.pdf',
    '.zip',
    '.tar',
    '.gz',
  ]

  if (unsupportedExtensions.some((ext) => pathname.endsWith(ext))) {
    return {
      valid: false,
      error: new ContentExtractionError(
        'URL appears to point to a media file rather than a webpage',
        'UNSUPPORTED_CONTENT'
      ),
    }
  }

  // Normalize URL (remove fragment, etc.)
  const normalizedURL = parsedURL.origin + parsedURL.pathname + parsedURL.search

  return {
    valid: true,
    normalizedURL,
  }
}

/**
 * Quick check if a string might be a valid URL (for UI validation)
 * Less strict than validateURL, used for real-time feedback
 */
export function isLikelyURL(input: string): boolean {
  if (!input || input.trim().length === 0) {
    return false
  }

  const trimmed = input.trim()

  // Check if it starts with a protocol
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return true
  }

  // Check if it looks like a domain (has a dot and no spaces)
  if (trimmed.includes('.') && !trimmed.includes(' ')) {
    return true
  }

  return false
}
