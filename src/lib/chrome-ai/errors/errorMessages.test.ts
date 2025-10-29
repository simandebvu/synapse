import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  getMinimumVersion,
  buildNotAvailableMessage,
  buildNotSupportedMessage,
  buildBrowserOnlyMessage,
  buildInitializationFailedMessage,
  buildOperationFailedMessage,
  buildInvalidInputMessage,
  buildAbortMessage,
  getSetupInstructions,
  ErrorMessages,
} from './errorMessages'
import * as browserCompat from '../browserCompatibility'

// Mock the browser detection module
vi.mock('../browserCompatibility', async () => {
  const actual = await vi.importActual('../browserCompatibility')
  return {
    ...actual,
    detectBrowser: vi.fn(),
  }
})

describe('errorMessages', () => {
  beforeEach(() => {
    // Default mock: Chrome 130
    vi.mocked(browserCompat.detectBrowser).mockReturnValue({
      isChrome: true,
      version: 130,
      name: 'chrome',
      channel: 'stable',
      userAgent: 'test',
      isSupported: true,
      meetsMinimumVersion: true,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('getMinimumVersion', () => {
    it('should return minimum version as string', () => {
      const version = getMinimumVersion()
      expect(version).toBe('130')
      expect(typeof version).toBe('string')
    })
  })

  describe('buildNotAvailableMessage', () => {
    it('should build message for Chrome with correct version', () => {
      const message = buildNotAvailableMessage('Rewriter API', 'rewriter-api')

      expect(message).toContain('Rewriter API is not available')
      expect(message).toMatch(/Chrome \d+\+/) // Version-agnostic pattern
      expect(message).toContain('://flags') // Check for flags URL without hardcoding 'chrome'
      expect(message).toContain('rewriter-api')
    })

    it('should mention non-Chrome browser when detected', () => {
      vi.mocked(browserCompat.detectBrowser).mockReturnValue({
        isChrome: false,
        version: null,
        name: 'firefox',
        channel: 'unknown',
        userAgent: 'test',
        isSupported: false,
        meetsMinimumVersion: false,
      })

      const message = buildNotAvailableMessage('Translator API', 'translator-api')

      expect(message).toContain('currently using a non-Chrome browser')
    })

    it('should mention outdated Chrome version', () => {
      vi.mocked(browserCompat.detectBrowser).mockReturnValue({
        isChrome: true,
        version: 120,
        name: 'chrome',
        channel: 'stable',
        userAgent: 'test',
        isSupported: false,
        meetsMinimumVersion: false,
      })

      const message = buildNotAvailableMessage('Prompt API', 'prompt-api')

      expect(message).toMatch(/Current version: Chrome \d+/)
      expect(message).toContain('120') // Verify mock version appears in message
    })

    it('should include flag name in message', () => {
      const message = buildNotAvailableMessage('Test API', 'test-flag')

      expect(message).toContain('test-flag')
    })

    it('should work with different API names', () => {
      const message1 = buildNotAvailableMessage('API One', 'flag-one')
      const message2 = buildNotAvailableMessage('API Two', 'flag-two')

      expect(message1).toContain('API One')
      expect(message2).toContain('API Two')
    })
  })

  describe('buildNotSupportedMessage', () => {
    it('should build message for non-Chrome browsers', () => {
      vi.mocked(browserCompat.detectBrowser).mockReturnValue({
        isChrome: false,
        version: null,
        name: 'safari',
        channel: 'unknown',
        userAgent: 'test',
        isSupported: false,
        meetsMinimumVersion: false,
      })

      const message = buildNotSupportedMessage('Rewriter API')

      expect(message).toContain('not supported on this device')
      expect(message).toContain('Chrome browser is required')
      expect(message).toContain('Other browsers are not supported')
      expect(message).toContain('Chrome Canary')
    })

    it('should mention version upgrade for old Chrome', () => {
      vi.mocked(browserCompat.detectBrowser).mockReturnValue({
        isChrome: true,
        version: 100,
        name: 'chrome',
        channel: 'stable',
        userAgent: 'test',
        isSupported: false,
        meetsMinimumVersion: false,
      })

      const message = buildNotSupportedMessage('Translator API')

      expect(message).toMatch(/Chrome version \(\d+\) is too old/)
      expect(message).toContain('100') // Verify mock version appears
      expect(message).toMatch(/Chrome \d+\+ is required/)
      expect(message).toContain('upgrade to Chrome Canary')
    })

    it('should mention system requirements for recent Chrome', () => {
      vi.mocked(browserCompat.detectBrowser).mockReturnValue({
        isChrome: true,
        version: 130,
        name: 'chrome',
        channel: 'stable',
        userAgent: 'test',
        isSupported: true,
        meetsMinimumVersion: true,
      })

      const message = buildNotSupportedMessage('Prompt API')

      expect(message).toContain('system requirements')
      expect(message).toMatch(/Chrome \d+\+/)
      expect(message).toContain('sufficient RAM/VRAM')
    })
  })

  describe('buildBrowserOnlyMessage', () => {
    it('should indicate browser environment requirement', () => {
      const message = buildBrowserOnlyMessage('Rewriter API')

      expect(message).toBe('Rewriter API is only available in browser environment')
    })

    it('should work with different API names', () => {
      expect(buildBrowserOnlyMessage('Test API')).toContain('Test API')
      expect(buildBrowserOnlyMessage('Custom API')).toContain('Custom API')
    })
  })

  describe('buildInitializationFailedMessage', () => {
    it('should build message without operation', () => {
      const message = buildInitializationFailedMessage('Rewriter API')

      expect(message).toBe('Failed to initialize Rewriter API')
    })

    it('should build message with operation', () => {
      const message = buildInitializationFailedMessage('Translator API', 'model download')

      expect(message).toBe('Failed to initialize Translator API: model download failed')
    })

    it('should include operation details when provided', () => {
      const message = buildInitializationFailedMessage('Prompt API', 'capabilities check')

      expect(message).toContain('capabilities check failed')
    })
  })

  describe('buildOperationFailedMessage', () => {
    it('should build message without reason', () => {
      const message = buildOperationFailedMessage('translation')

      expect(message).toBe('translation operation failed')
    })

    it('should build message with reason', () => {
      const message = buildOperationFailedMessage('rewrite', 'input too long')

      expect(message).toBe('rewrite operation failed: input too long')
    })

    it('should preserve operation name casing', () => {
      expect(buildOperationFailedMessage('Translation')).toContain('Translation')
      expect(buildOperationFailedMessage('REWRITE')).toContain('REWRITE')
    })
  })

  describe('buildInvalidInputMessage', () => {
    it('should combine field and requirement', () => {
      const message = buildInvalidInputMessage('Input text', 'cannot be empty')

      expect(message).toBe('Input text cannot be empty')
    })

    it('should work with different field names', () => {
      expect(buildInvalidInputMessage('URL', 'must be valid')).toBe('URL must be valid')
      expect(buildInvalidInputMessage('File', 'is required')).toBe('File is required')
    })
  })

  describe('buildAbortMessage', () => {
    it('should indicate operation was aborted', () => {
      const message = buildAbortMessage('Rewrite operation')

      expect(message).toBe('Rewrite operation was aborted')
    })

    it('should work with different operations', () => {
      expect(buildAbortMessage('Translation')).toBe('Translation was aborted')
      expect(buildAbortMessage('Analysis')).toBe('Analysis was aborted')
    })
  })

  describe('getSetupInstructions', () => {
    it('should include minimum version requirement', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toMatch(/Chrome \d+\+/)
    })

    it('should include Chrome Canary download link', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toContain('https://www.google.com/chrome/canary/')
    })

    it('should include chrome://flags reference', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toContain('chrome://flags')
    })

    it('should list required flags', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toContain('optimization-guide-on-device-model')
      expect(instructions).toContain('prompt-api-for-gemini-nano')
    })

    it('should include restart instruction', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toContain('Restart Chrome')
    })

    it('should include model download steps', () => {
      const instructions = getSetupInstructions()

      expect(instructions).toContain('chrome://components')
      expect(instructions).toContain('Optimization Guide On Device Model')
      expect(instructions).toContain('Check for update')
    })

    it('should be properly formatted as multi-line', () => {
      const instructions = getSetupInstructions()
      const lines = instructions.split('\n')

      expect(lines.length).toBeGreaterThan(5)
    })
  })

  // Common tests for all error message APIs
  describe.each([
    {
      name: 'Rewriter',
      messages: ErrorMessages.Rewriter,
      apiName: 'Rewriter API',
      flag: 'rewriter-api',
    },
    {
      name: 'Translator',
      messages: ErrorMessages.Translator,
      apiName: 'Translator API',
      flag: 'translator-api',
    },
    {
      name: 'LanguageDetector',
      messages: ErrorMessages.LanguageDetector,
      apiName: 'Language Detector API',
      flag: 'translator-api',
    },
    {
      name: 'Prompt',
      messages: ErrorMessages.Prompt,
      apiName: 'Language Model API',
      flag: 'prompt-api-for-gemini-nano',
    },
  ])('ErrorMessages - $name (Common)', ({ messages, apiName, flag }) => {
    it('should generate not available message', () => {
      const message = messages.notAvailable()

      expect(message).toContain(apiName)
      expect(message).toContain('not available')
      expect(message).toContain(flag)
    })

    it('should generate not supported message', () => {
      const message = messages.notSupported()

      expect(message).toContain(apiName)
      expect(message).toContain('not supported')
    })

    it('should generate browser only message', () => {
      const message = messages.browserOnly()

      expect(message).toContain(apiName)
      expect(message).toContain('browser environment')
    })

    it('should generate aborted message', () => {
      const message = messages.aborted()

      expect(message).toMatch(/was aborted/)
    })
  })

  // API-specific tests
  describe('ErrorMessages - Rewriter (Specific)', () => {
    it('should generate init failed message without operation', () => {
      const message = ErrorMessages.Rewriter.initFailed()
      expect(message).toBe('Failed to initialize Rewriter API')
    })

    it('should generate init failed message with operation', () => {
      const message = ErrorMessages.Rewriter.initFailed('create session')
      expect(message).toContain('create session failed')
    })

    it('should generate empty input message', () => {
      const message = ErrorMessages.Rewriter.emptyInput()
      expect(message).toBe('Input text cannot be empty')
    })

    it('should generate rewrite failed message without reason', () => {
      const message = ErrorMessages.Rewriter.rewriteFailed()
      expect(message).toBe('Rewrite operation failed')
    })

    it('should generate rewrite failed message with reason', () => {
      const message = ErrorMessages.Rewriter.rewriteFailed('timeout')
      expect(message).toBe('Rewrite operation failed: timeout')
    })
  })

  describe('ErrorMessages - Translator (Specific)', () => {
    it('should generate empty input message', () => {
      const message = ErrorMessages.Translator.emptyInput()
      expect(message).toBe('Input text cannot be empty')
    })

    it('should generate missing languages message', () => {
      const message = ErrorMessages.Translator.missingLanguages()
      expect(message).toContain('Source and target languages')
      expect(message).toContain('required for translation')
    })

    it('should generate translation failed message without reason', () => {
      const message = ErrorMessages.Translator.translationFailed()
      expect(message).toBe('Translation operation failed')
    })

    it('should generate translation failed message with reason', () => {
      const message = ErrorMessages.Translator.translationFailed('network error')
      expect(message).toContain('Translation operation failed')
      expect(message).toContain('network error')
    })

    it('should generate detection failed message without reason', () => {
      const message = ErrorMessages.Translator.detectionFailed()
      expect(message).toBe('Language detection operation failed')
    })

    it('should generate detection failed message with reason', () => {
      const message = ErrorMessages.Translator.detectionFailed('input too short')
      expect(message).toContain('Language detection operation failed')
      expect(message).toContain('input too short')
    })
  })

  describe('ErrorMessages - LanguageDetector (Specific)', () => {
    it('should generate init failed message', () => {
      const message = ErrorMessages.LanguageDetector.initFailed('test')
      expect(message).toContain('Language Detector API')
      expect(message).toContain('test failed')
    })
  })

  describe('ErrorMessages - Prompt (Specific)', () => {
    it('should generate empty input message', () => {
      const message = ErrorMessages.Prompt.emptyInput()
      expect(message).toBe('Input prompt cannot be empty')
    })

    it('should generate prompt failed message without reason', () => {
      const message = ErrorMessages.Prompt.promptFailed()
      expect(message).toBe('Prompt operation failed')
    })

    it('should generate prompt failed message with reason', () => {
      const message = ErrorMessages.Prompt.promptFailed('quota exceeded')
      expect(message).toContain('Prompt operation failed')
      expect(message).toContain('quota exceeded')
    })
  })
})
