/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// Mock the textValidation module
vi.mock('@/lib/utils/textValidation', () => ({
  validateText: vi.fn(),
  getTextStats: vi.fn(),
  getWarningMessage: vi.fn(),
  sanitizeText: vi.fn(),
}))

import { useTextInput } from './useTextInput'
import { validateText, getTextStats, getWarningMessage, sanitizeText } from '@/lib/utils/textValidation'

describe('useTextInput', () => {
  const mockStats = {
    characters: 100,
    words: 20,
    sentences: 5,
    paragraphs: 2,
    readingTime: 1,
  }

  const mockValidationValid = {
    isValid: true,
    errors: [],
    warnings: [],
  }

  const mockValidationInvalid = {
    isValid: false,
    errors: ['Text is too short'],
    warnings: [],
  }

  beforeEach(() => {
    vi.useFakeTimers()

    vi.mocked(getTextStats).mockReturnValue(mockStats)
    vi.mocked(getWarningMessage).mockReturnValue(null)
    vi.mocked(validateText).mockReturnValue(mockValidationValid)
    vi.mocked(sanitizeText).mockImplementation((text) => text)
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  describe('initialization', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() => useTextInput())

      expect(result.current.text).toBe('')
      expect(result.current.validation).toBeNull()
      expect(result.current.status).toBe('idle')
      expect(result.current.processingStartTime).toBeNull()
      expect(result.current.elapsedTime).toBeNull()
      expect(result.current.isValid).toBe(true)
    })

    it('should initialize with initialText', () => {
      const { result } = renderHook(() =>
        useTextInput({ initialText: 'Hello world' })
      )

      expect(result.current.text).toBe('Hello world')
    })

    it('should initialize with validateOnChange disabled', () => {
      const { result } = renderHook(() =>
        useTextInput({ validateOnChange: false })
      )

      act(() => {
        result.current.setText('Some text')
      })

      expect(result.current.validation).toBeNull()
      expect(validateText).not.toHaveBeenCalled()
    })
  })

  describe('text management', () => {
    it('should set text', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('New text')
      })

      expect(result.current.text).toBe('New text')
    })

    it('should clear text and reset state', () => {
      const { result } = renderHook(() => useTextInput({ initialText: 'Initial' }))

      act(() => {
        result.current.setStatus('processing')
      })

      act(() => {
        result.current.clearText()
      })

      expect(result.current.text).toBe('')
      expect(result.current.validation).toBeNull()
      expect(result.current.status).toBe('idle')
      expect(result.current.processingStartTime).toBeNull()
      expect(result.current.elapsedTime).toBeNull()
    })
  })

  describe('statistics', () => {
    it('should compute stats for text', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Hello world')
      })

      expect(getTextStats).toHaveBeenCalledWith('Hello world')
      expect(result.current.stats).toEqual(mockStats)
    })

    it('should update stats when text changes', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('First text')
      })

      const updatedStats = { ...mockStats, words: 10 }
      vi.mocked(getTextStats).mockReturnValue(updatedStats)

      act(() => {
        result.current.setText('Second text')
      })

      expect(result.current.stats).toEqual(updatedStats)
    })

    it('should get warning message from stats', () => {
      vi.mocked(getWarningMessage).mockReturnValue('Text is too long')

      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Very long text...')
      })

      expect(getWarningMessage).toHaveBeenCalledWith(mockStats)
      expect(result.current.warningMessage).toBe('Text is too long')
    })
  })

  describe('validation', () => {
    it('should validate text on change when validateOnChange is true', () => {
      const { result } = renderHook(() => useTextInput({ validateOnChange: true }))

      act(() => {
        result.current.setText('Test text')
      })

      expect(validateText).toHaveBeenCalledWith('Test text')
      expect(result.current.validation).toEqual(mockValidationValid)
    })

    it('should not validate on change when validateOnChange is false', () => {
      const { result } = renderHook(() => useTextInput({ validateOnChange: false }))

      act(() => {
        result.current.setText('Test text')
      })

      expect(validateText).not.toHaveBeenCalled()
      expect(result.current.validation).toBeNull()
    })

    it('should clear validation when text is empty', () => {
      const { result } = renderHook(() => useTextInput({ initialText: 'Initial text' }))

      act(() => {
        result.current.setText('')
      })

      expect(result.current.validation).toBeNull()
    })

    it('should not validate empty text', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
      })

      vi.clearAllMocks()

      act(() => {
        result.current.setText('')
      })

      expect(validateText).not.toHaveBeenCalled()
    })

    it('should update isValid based on validation result', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Valid text')
      })

      expect(result.current.isValid).toBe(true)

      vi.mocked(validateText).mockReturnValue(mockValidationInvalid)

      act(() => {
        result.current.setText('Invalid')
      })

      expect(result.current.isValid).toBe(false)
    })

    it('should consider empty text as valid', () => {
      const { result } = renderHook(() => useTextInput())

      expect(result.current.isValid).toBe(true)
      expect(result.current.validation).toBeNull()
    })
  })

  describe('callbacks', () => {
    it('should call onTextChange when text changes', () => {
      const onTextChange = vi.fn()
      const { result } = renderHook(() => useTextInput({ onTextChange }))

      act(() => {
        result.current.setText('New text')
      })

      expect(onTextChange).toHaveBeenCalledWith('New text')
    })

    it('should call onTextChange on initial render with initialText', () => {
      const onTextChange = vi.fn()

      renderHook(() =>
        useTextInput({ initialText: 'Initial', onTextChange })
      )

      expect(onTextChange).toHaveBeenCalledWith('Initial')
    })

    it('should not call onTextChange if not provided', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('New text')
      })

      // Should not throw error
      expect(result.current.text).toBe('New text')
    })
  })

  describe('processing', () => {
    it('should start processing when validation passes', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Valid text')
      })

      let startResult: boolean = false
      act(() => {
        startResult = result.current.startProcessing()
      })

      expect(startResult).toBe(true)
      expect(result.current.status).toBe('validating')
      expect(result.current.processingStartTime).toBeTruthy()
      expect(result.current.elapsedTime).toBe(0)
    })

    it('should not start processing when validation fails', () => {
      vi.mocked(validateText).mockReturnValue(mockValidationInvalid)

      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Invalid text')
      })

      let startResult: boolean = false
      act(() => {
        startResult = result.current.startProcessing()
      })

      expect(startResult).toBe(false)
      expect(result.current.status).toBe('error')
      expect(result.current.validation).toEqual(mockValidationInvalid)
    })

    it('should update elapsed time during processing', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Valid text')
      })

      act(() => {
        result.current.startProcessing()
      })

      expect(result.current.elapsedTime).toBe(0)

      act(() => {
        vi.advanceTimersByTime(250)
      })

      // Interval updates elapsedTime
      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(200)
    })

    it('should update elapsed time during validating status', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
        result.current.startProcessing()
      })

      // Status is 'validating' after startProcessing
      expect(result.current.status).toBe('validating')

      act(() => {
        vi.advanceTimersByTime(500)
      })

      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(400)
    })

    it('should update elapsed time during initializing status', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
        result.current.startProcessing()
        result.current.setStatus('initializing')
      })

      act(() => {
        vi.advanceTimersByTime(300)
      })

      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(200)
    })

    it('should stop updating elapsed time when processing completes', async () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
        result.current.startProcessing()
      })

      act(() => {
        vi.advanceTimersByTime(500)
      })

      const elapsedAfterProcessing = result.current.elapsedTime

      act(() => {
        result.current.setStatus('idle')
      })

      act(() => {
        vi.advanceTimersByTime(500)
      })

      // Elapsed time should not update after status changes to idle
      expect(result.current.elapsedTime).toBe(elapsedAfterProcessing)
    })

    it('should reset processing state', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
        result.current.startProcessing()
      })

      expect(result.current.status).toBe('validating')

      act(() => {
        result.current.resetProcessing()
      })

      expect(result.current.status).toBe('idle')
      expect(result.current.processingStartTime).toBeNull()
      expect(result.current.elapsedTime).toBeNull()
    })
  })

  describe('actions', () => {
    it('should handle paste event and sanitize text', () => {
      vi.mocked(sanitizeText).mockReturnValue('Sanitized text')

      const { result } = renderHook(() => useTextInput())

      const mockEvent = {
        preventDefault: vi.fn(),
        clipboardData: {
          getData: vi.fn().mockReturnValue('Pasted text with formatting'),
        },
      } as unknown as ClipboardEvent

      act(() => {
        result.current.handlePaste(mockEvent)
      })

      expect(mockEvent.preventDefault).toHaveBeenCalled()
      expect(mockEvent.clipboardData?.getData).toHaveBeenCalledWith('text/plain')
      expect(sanitizeText).toHaveBeenCalledWith('Pasted text with formatting')
      expect(result.current.text).toBe('Sanitized text')
    })

    it('should handle paste with no clipboard data', () => {
      const { result } = renderHook(() => useTextInput())

      const mockEvent = {
        preventDefault: vi.fn(),
        clipboardData: null,
      } as unknown as ClipboardEvent

      act(() => {
        result.current.handlePaste(mockEvent)
      })

      expect(mockEvent.preventDefault).toHaveBeenCalled()
      expect(result.current.text).toBe('')
    })

    it('should handle example load and sanitize text', () => {
      vi.mocked(sanitizeText).mockReturnValue('Sanitized example')

      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Current text')
        result.current.setStatus('processing')
      })

      act(() => {
        result.current.handleExampleLoad('Example text')
      })

      expect(sanitizeText).toHaveBeenCalledWith('Example text')
      expect(result.current.text).toBe('Sanitized example')
      expect(result.current.status).toBe('idle')
      expect(result.current.processingStartTime).toBeNull()
      expect(result.current.elapsedTime).toBeNull()
    })
  })

  describe('status management', () => {
    it('should set status', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setStatus('processing')
      })

      expect(result.current.status).toBe('processing')
    })

    it('should handle all status transitions', () => {
      const { result } = renderHook(() => useTextInput())

      const statuses: Array<'idle' | 'validating' | 'initializing' | 'processing' | 'error' | 'complete'> = [
        'validating',
        'initializing',
        'processing',
        'complete',
        'error',
        'idle',
      ]

      statuses.forEach((status) => {
        act(() => {
          result.current.setStatus(status)
        })
        expect(result.current.status).toBe(status)
      })
    })
  })

  describe('edge cases', () => {
    it('should handle rapid text changes', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text 1')
        result.current.setText('Text 2')
        result.current.setText('Text 3')
      })

      expect(result.current.text).toBe('Text 3')
    })

    it('should handle validation errors during processing', () => {
      const { result } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Initial text')
      })

      // Change validation to fail
      vi.mocked(validateText).mockReturnValue(mockValidationInvalid)

      act(() => {
        result.current.startProcessing()
      })

      expect(result.current.status).toBe('error')
      expect(result.current.isValid).toBe(false)
    })

    it('should cleanup interval on unmount', () => {
      const { result, unmount } = renderHook(() => useTextInput())

      act(() => {
        result.current.setText('Text')
        result.current.startProcessing()
      })

      const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')

      unmount()

      expect(clearIntervalSpy).toHaveBeenCalled()

      clearIntervalSpy.mockRestore()
    })
  })
})
