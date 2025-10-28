/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// Mock the capabilities module
vi.mock('@/lib/chrome-ai/capabilities', () => ({
  detectChromeAiCapabilities: vi.fn(),
}))

import { useChromeAiCapabilities } from './useChromeAiCapabilities'
import { detectChromeAiCapabilities } from '@/lib/chrome-ai/capabilities'

describe('useChromeAiCapabilities', () => {
  const mockCapabilities = {
    hasPromptApi: true,
    hasRewriterApi: true,
    hasTranslatorApi: false,
    hasSummarizerApi: true,
    hasWriterApi: true,
    isChrome: true,
    chromeVersion: '128.0.0.0',
    allApisAvailable: false,
  }

  beforeEach(() => {
    vi.mocked(detectChromeAiCapabilities).mockReturnValue(mockCapabilities)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should return initial capabilities on mount', () => {
    const { result } = renderHook(() => useChromeAiCapabilities())

    expect(result.current).toEqual(mockCapabilities)
    expect(detectChromeAiCapabilities).toHaveBeenCalledTimes(1)
  })

  it('should re-detect capabilities on window focus', () => {
    const { result } = renderHook(() => useChromeAiCapabilities())

    const updatedCapabilities = {
      ...mockCapabilities,
      hasTranslatorApi: true,
      allApisAvailable: true,
    }

    vi.mocked(detectChromeAiCapabilities).mockReturnValue(updatedCapabilities)

    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    expect(result.current).toEqual(updatedCapabilities)
    expect(detectChromeAiCapabilities).toHaveBeenCalledTimes(2)
  })

  it('should re-detect capabilities on visibilitychange', () => {
    const { result } = renderHook(() => useChromeAiCapabilities())

    const updatedCapabilities = {
      ...mockCapabilities,
      hasSummarizerApi: false,
    }

    vi.mocked(detectChromeAiCapabilities).mockReturnValue(updatedCapabilities)

    act(() => {
      window.dispatchEvent(new Event('visibilitychange'))
    })

    expect(result.current).toEqual(updatedCapabilities)
    expect(detectChromeAiCapabilities).toHaveBeenCalledTimes(2)
  })

  it('should cleanup event listeners on unmount', () => {
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')

    const { unmount } = renderHook(() => useChromeAiCapabilities())

    unmount()

    expect(removeEventListenerSpy).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(removeEventListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function))

    removeEventListenerSpy.mockRestore()
  })

  it('should handle multiple focus events', () => {
    const { result } = renderHook(() => useChromeAiCapabilities())

    const capabilities1 = { ...mockCapabilities, hasPromptApi: false }
    const capabilities2 = { ...mockCapabilities, hasRewriterApi: false }

    vi.mocked(detectChromeAiCapabilities).mockReturnValueOnce(capabilities1)
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(result.current).toEqual(capabilities1)

    vi.mocked(detectChromeAiCapabilities).mockReturnValueOnce(capabilities2)
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(result.current).toEqual(capabilities2)
  })
})
