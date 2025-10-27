/**
 * Shared error message utilities for Chrome AI APIs
 * Provides consistent, context-aware error messages across all APIs
 */

import { CHROME_AI_REQUIREMENTS } from '../browserCompatibility'
import { detectBrowser } from '../browserCompatibility'

/**
 * Get the minimum Chrome version requirement as a string
 */
export const getMinimumVersion = (): string => {
  return `${CHROME_AI_REQUIREMENTS.minimumChromeVersion}`
}

/**
 * Build a "not available in browser" error message
 * @param apiName - Name of the API (e.g., "Rewriter API", "Translator API")
 * @param flagName - Chrome flag name required for the API
 * @returns Detailed error message with setup instructions
 */
export const buildNotAvailableMessage = (apiName: string, flagName: string): string => {
  const minVersion = getMinimumVersion()
  const browser = detectBrowser()

  let message = `${apiName} is not available in this browser. `
  message += `Ensure you are using Chrome ${minVersion}+ with the appropriate flags enabled. `

  // Add browser-specific context
  if (!browser.isChrome) {
    message += 'You are currently using a non-Chrome browser. '
  } else if (browser.version && browser.version < CHROME_AI_REQUIREMENTS.minimumChromeVersion) {
    message += `Current version: Chrome ${browser.version}. `
  }

  message += `Check chrome://flags for "${flagName}" and related flags.`

  return message
}

/**
 * Build a "not supported" error message for unsupported devices/browsers
 * @param apiName - Name of the API
 * @returns Error message explaining system requirements
 */
export const buildNotSupportedMessage = (apiName: string): string => {
  const minVersion = getMinimumVersion()
  const browser = detectBrowser()

  let message = `${apiName} is not supported on this device. `

  if (!browser.isChrome) {
    message += 'Chrome browser is required. Other browsers are not supported. '
    message += `Please install Chrome Canary (version ${minVersion}+).`
  } else if (browser.version && browser.version < CHROME_AI_REQUIREMENTS.minimumChromeVersion) {
    message += `Your Chrome version (${browser.version}) is too old. `
    message += `Chrome ${minVersion}+ is required. Please upgrade to Chrome Canary.`
  } else {
    message += `Make sure you meet the system requirements (Chrome ${minVersion}+, sufficient RAM/VRAM).`
  }

  return message
}

/**
 * Build a "browser only" error message
 * @param apiName - Name of the API
 * @returns Error message for non-browser environments
 */
export const buildBrowserOnlyMessage = (apiName: string): string => {
  return `${apiName} is only available in browser environment`
}

/**
 * Build an initialization failed message
 * @param apiName - Name of the API
 * @param operation - Specific operation that failed
 * @returns Error message
 */
export const buildInitializationFailedMessage = (apiName: string, operation?: string): string => {
  if (operation) {
    return `Failed to initialize ${apiName}: ${operation} failed`
  }
  return `Failed to initialize ${apiName}`
}

/**
 * Build an operation failed message
 * @param operation - Name of the operation (e.g., "translation", "rewrite")
 * @param reason - Optional reason for failure
 * @returns Error message
 */
export const buildOperationFailedMessage = (operation: string, reason?: string): string => {
  if (reason) {
    return `${operation} operation failed: ${reason}`
  }
  return `${operation} operation failed`
}

/**
 * Build an invalid input message
 * @param field - Name of the invalid field
 * @param requirement - What the field should be
 * @returns Error message
 */
export const buildInvalidInputMessage = (field: string, requirement: string): string => {
  return `${field} ${requirement}`
}

/**
 * Build an abort message
 * @param operation - Name of the operation that was aborted
 * @returns Error message
 */
export const buildAbortMessage = (operation: string): string => {
  return `${operation} was aborted`
}

/**
 * Get setup instructions for Chrome AI APIs
 * @returns Multi-line string with setup steps
 */
export const getSetupInstructions = (): string => {
  const minVersion = getMinimumVersion()
  return [
    `Chrome AI APIs require Chrome ${minVersion}+ with specific flags enabled.`,
    'Setup steps:',
    '1. Install Chrome Canary (https://www.google.com/chrome/canary/)',
    '2. Open chrome://flags',
    '3. Enable required flags:',
    ...CHROME_AI_REQUIREMENTS.requiredFlags.map(f => `   - ${f.name}: ${f.value}`),
    '4. Restart Chrome completely',
    '5. Download AI model from chrome://components',
    '   - Find "Optimization Guide On Device Model"',
    '   - Click "Check for update"',
    '6. Refresh this page',
  ].join('\n')
}

/**
 * API-specific error message builders
 */
export const ErrorMessages = {
  Rewriter: {
    notAvailable: () => buildNotAvailableMessage('Rewriter API', 'rewriter-api'),
    notSupported: () => buildNotSupportedMessage('Rewriter API'),
    browserOnly: () => buildBrowserOnlyMessage('Rewriter API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Rewriter API', operation),
    emptyInput: () => buildInvalidInputMessage('Input text', 'cannot be empty'),
    rewriteFailed: (reason?: string) => buildOperationFailedMessage('Rewrite', reason),
    aborted: () => buildAbortMessage('Rewrite operation'),
  },

  Translator: {
    notAvailable: () => buildNotAvailableMessage('Translator API', 'translator-api'),
    notSupported: () => buildNotSupportedMessage('Translator API'),
    browserOnly: () => buildBrowserOnlyMessage('Translator API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Translator API', operation),
    emptyInput: () => buildInvalidInputMessage('Input text', 'cannot be empty'),
    missingLanguages: () => buildInvalidInputMessage('Source and target languages', 'are required for translation'),
    translationFailed: (reason?: string) => buildOperationFailedMessage('Translation', reason),
    detectionFailed: (reason?: string) => buildOperationFailedMessage('Language detection', reason),
    aborted: () => buildAbortMessage('Translation operation'),
  },

  LanguageDetector: {
    notAvailable: () => buildNotAvailableMessage('Language Detector API', 'translator-api'),
    notSupported: () => buildNotSupportedMessage('Language Detector API'),
    browserOnly: () => buildBrowserOnlyMessage('Language Detector API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Language Detector API', operation),
    aborted: () => buildAbortMessage('Language detection'),
  },

  Prompt: {
    notAvailable: () => buildNotAvailableMessage('Language Model API', 'prompt-api-for-gemini-nano'),
    notSupported: () => buildNotSupportedMessage('Language Model API'),
    browserOnly: () => buildBrowserOnlyMessage('Language Model API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Language Model API', operation),
    emptyInput: () => buildInvalidInputMessage('Input prompt', 'cannot be empty'),
    promptFailed: (reason?: string) => buildOperationFailedMessage('Prompt', reason),
    aborted: () => buildAbortMessage('Prompt operation'),
  },

  Writer: {
    notAvailable: () => buildNotAvailableMessage('Writer API', 'writer-api'),
    notSupported: () => buildNotSupportedMessage('Writer API'),
    browserOnly: () => buildBrowserOnlyMessage('Writer API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Writer API', operation),
    emptyInput: () => buildInvalidInputMessage('Input text', 'cannot be empty'),
    writeFailed: (reason?: string) => buildOperationFailedMessage('Write', reason),
    aborted: () => buildAbortMessage('Write operation'),
  },

  Proofreader: {
    notAvailable: () => buildNotAvailableMessage('Proofreader API', 'proofreader-api'),
    notSupported: () => buildNotSupportedMessage('Proofreader API'),
    browserOnly: () => buildBrowserOnlyMessage('Proofreader API'),
    initFailed: (operation?: string) => buildInitializationFailedMessage('Proofreader API', operation),
    emptyInput: () => buildInvalidInputMessage('Input text', 'cannot be empty'),
    proofreadFailed: (reason?: string) => buildOperationFailedMessage('Proofread', reason),
    aborted: () => buildAbortMessage('Proofread operation'),
  },
}
