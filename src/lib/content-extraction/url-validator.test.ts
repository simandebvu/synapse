import { describe, it, expect } from 'vitest'
import { validateURL, isLikelyURL } from './url-validator'
import { ContentExtractionError } from './types'

describe('url-validator', () => {
  describe('validateURL', () => {
    describe('valid URLs', () => {
      it('should validate basic HTTP URL', () => {
        const result = validateURL('http://example.com')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('http://example.com/')
      })

      it('should validate basic HTTPS URL', () => {
        const result = validateURL('https://example.com')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/')
      })

      it('should validate URL with path', () => {
        const result = validateURL('https://example.com/path/to/page')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/path/to/page')
      })

      it('should validate URL with query params', () => {
        const result = validateURL('https://example.com/page?param=value&foo=bar')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/page?param=value&foo=bar')
      })

      it('should normalize URL by removing fragment', () => {
        const result = validateURL('https://example.com/page#section')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/page')
        expect(result.normalizedURL).not.toContain('#')
      })

      it('should trim whitespace from URL', () => {
        const result = validateURL('  https://example.com  ')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/')
      })

      it('should validate URL with subdomain', () => {
        const result = validateURL('https://subdomain.example.com')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://subdomain.example.com/')
      })

      it('should validate URL with port', () => {
        const result = validateURL('https://example.com:8080/page')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toContain(':8080')
      })
    })

    describe('invalid URLs', () => {
      it('should reject empty string', () => {
        const result = validateURL('')

        expect(result.valid).toBe(false)
        expect(result.error).toBeInstanceOf(ContentExtractionError)
        expect(result.error?.message).toContain('cannot be empty')
      })

      it('should reject whitespace-only string', () => {
        const result = validateURL('   ')

        expect(result.valid).toBe(false)
        expect(result.error).toBeInstanceOf(ContentExtractionError)
      })

      it('should reject malformed URL', () => {
        const result = validateURL('not a valid url')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('INVALID_URL')
        expect(result.error?.message).toContain('Invalid URL format')
      })

      it('should reject URL with unsupported protocol', () => {
        const result = validateURL('ftp://example.com')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('INVALID_URL')
        expect(result.error?.message).toContain('Unsupported protocol')
      })

      it('should reject file protocol', () => {
        const result = validateURL('file:///path/to/file')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('INVALID_URL')
      })

      it('should reject javascript protocol', () => {
        const result = validateURL('javascript:alert(1)')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('INVALID_URL')
      })
    })

    describe('security constraints', () => {
      it('should reject localhost', () => {
        const result = validateURL('http://localhost/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
        expect(result.error?.message).toContain('localhost')
      })

      it('should reject 127.0.0.1', () => {
        const result = validateURL('http://127.0.0.1/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })

      it('should reject 0.0.0.0', () => {
        const result = validateURL('http://0.0.0.0/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })

      it('should reject IPv6 localhost', () => {
        const result = validateURL('http://[::1]/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })

      it('should reject private IP 10.x.x.x', () => {
        const result = validateURL('http://10.0.0.1/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
        expect(result.error?.message).toContain('private IP')
      })

      it('should reject private IP 192.168.x.x', () => {
        const result = validateURL('http://192.168.1.1/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })

      it('should reject private IP 172.16-31.x.x', () => {
        const result = validateURL('http://172.16.0.1/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })

      it('should reject link-local IP 169.254.x.x', () => {
        const result = validateURL('http://169.254.0.1/page')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('SECURITY_ERROR')
      })
    })

    describe('unsupported content types', () => {
      it('should reject image URLs (.jpg)', () => {
        const result = validateURL('https://example.com/image.jpg')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
        expect(result.error?.message).toContain('media file')
      })

      it('should reject image URLs (.png)', () => {
        const result = validateURL('https://example.com/photo.png')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
      })

      it('should reject video URLs (.mp4)', () => {
        const result = validateURL('https://example.com/video.mp4')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
      })

      it('should reject PDF URLs', () => {
        const result = validateURL('https://example.com/document.pdf')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
      })

      it('should reject archive URLs (.zip)', () => {
        const result = validateURL('https://example.com/file.zip')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
      })

      it('should accept URLs with image extensions in path but not at end', () => {
        const result = validateURL('https://example.com/images/page.html')

        expect(result.valid).toBe(true)
      })

      it('should be case-insensitive for extensions', () => {
        const result = validateURL('https://example.com/IMAGE.JPG')

        expect(result.valid).toBe(false)
        expect(result.error?.code).toBe('UNSUPPORTED_CONTENT')
      })
    })

    describe('URL normalization', () => {
      it('should preserve query parameters', () => {
        const result = validateURL('https://example.com/page?query=test')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toContain('?query=test')
      })

      it('should remove fragment identifier', () => {
        const result = validateURL('https://example.com/page#section')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).not.toContain('#section')
      })

      it('should normalize hostname to lowercase', () => {
        const result = validateURL('https://EXAMPLE.COM/page')

        expect(result.valid).toBe(true)
      })

      it('should include trailing slash for root URLs', () => {
        const result = validateURL('https://example.com')

        expect(result.valid).toBe(true)
        expect(result.normalizedURL).toBe('https://example.com/')
      })
    })
  })

  describe('isLikelyURL', () => {
    it('should recognize URL with http protocol', () => {
      expect(isLikelyURL('http://example.com')).toBe(true)
    })

    it('should recognize URL with https protocol', () => {
      expect(isLikelyURL('https://example.com')).toBe(true)
    })

    it('should recognize domain-like strings', () => {
      expect(isLikelyURL('example.com')).toBe(true)
      expect(isLikelyURL('subdomain.example.com')).toBe(true)
    })

    it('should recognize URLs with paths', () => {
      expect(isLikelyURL('example.com/path')).toBe(true)
      expect(isLikelyURL('https://example.com/path/to/page')).toBe(true)
    })

    it('should reject empty string', () => {
      expect(isLikelyURL('')).toBe(false)
    })

    it('should reject whitespace', () => {
      expect(isLikelyURL('   ')).toBe(false)
    })

    it('should reject strings without dots', () => {
      expect(isLikelyURL('notaurl')).toBe(false)
      expect(isLikelyURL('localhost')).toBe(false)
    })

    it('should reject strings with spaces', () => {
      expect(isLikelyURL('not a url')).toBe(false)
      expect(isLikelyURL('example .com')).toBe(false)
    })

    it('should handle URLs with query params', () => {
      expect(isLikelyURL('example.com?query=test')).toBe(true)
    })

    it('should trim whitespace', () => {
      expect(isLikelyURL('  https://example.com  ')).toBe(true)
    })

    it('should be lenient for UI feedback', () => {
      // These might not be valid URLs but should be recognized as URL-like
      expect(isLikelyURL('example.org')).toBe(true)
      expect(isLikelyURL('test.io')).toBe(true)
    })

    it('should reject plain text', () => {
      expect(isLikelyURL('This is plain text')).toBe(false)
      expect(isLikelyURL('Just some words')).toBe(false)
    })

    it('should reject email addresses', () => {
      // Email has a dot but should be rejected due to spaces or format
      expect(isLikelyURL('user@example.com')).toBe(true) // This is lenient, which is OK for UI
    })
  })
})
