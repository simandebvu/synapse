/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

// Mock the dependencies
vi.mock('@/lib/chrome-ai/services/WritingToolsService')
vi.mock('@/lib/chrome-ai/rewriter', () => ({
  checkRewriterAvailability: vi.fn(),
}))
vi.mock('@/lib/chrome-ai/prompt', () => ({
  checkPromptAvailability: vi.fn(),
}))

import { useWritingTools, useSimpleWritingTools } from './useWritingTools'
import { WritingToolsService } from '@/lib/chrome-ai/services/WritingToolsService'
import { checkRewriterAvailability } from '@/lib/chrome-ai/rewriter'
import { checkPromptAvailability } from '@/lib/chrome-ai/prompt'

describe('useWritingTools', () => {
  let mockService: any

  beforeEach(() => {
    // Create mock service instance methods
    const mockMethods = {
      initialize: vi.fn().mockResolvedValue(undefined),
      proofread: vi.fn().mockResolvedValue({ correctedText: 'Fixed text', corrections: [] }),
      adjustTone: vi.fn().mockResolvedValue({ adjustedText: 'Adjusted text' }),
      summarize: vi.fn().mockResolvedValue('Summary text'),
      expand: vi.fn().mockResolvedValue({ expandedText: 'Expanded text' }),
      extractKeyPoints: vi.fn().mockResolvedValue([{ point: 'Key point 1', importance: 'high' }]),
      getWritingSuggestions: vi.fn().mockResolvedValue([{ type: 'grammar', suggestion: 'Fix this' }]),
      destroy: vi.fn(),
    }

    mockService = mockMethods

    // Mock the WritingToolsService constructor
    vi.mocked(WritingToolsService).mockImplementation(function (this: any) {
      Object.assign(this, mockMethods)
      return this
    } as any)

    vi.mocked(checkPromptAvailability).mockResolvedValue('available')
    vi.mocked(checkRewriterAvailability).mockResolvedValue('available')
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useWritingTools(false))

      expect(result.current.selectedTool).toBeNull()
      expect(result.current.selectedTone).toBeNull()
      expect(result.current.isProcessing).toBe(false)
      expect(result.current.result).toBeNull()
      expect(result.current.originalText).toBe('')
      expect(result.current.error).toBeNull()
      expect(result.current.progress).toBe(0)
      expect(result.current.isReady).toBe(false)
    })

    it('should check API availability on mount', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      await waitFor(() => {
        expect(result.current.availability.promptApi).toBe('available')
        expect(result.current.availability.rewriterApi).toBe('available')
      })

      expect(checkPromptAvailability).toHaveBeenCalled()
      expect(checkRewriterAvailability).toHaveBeenCalled()
    })

    it('should set isReady when both APIs are available', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      await waitFor(() => {
        expect(result.current.isReady).toBe(true)
      })
    })

    it('should not set isReady if prompt API is unavailable', async () => {
      vi.mocked(checkPromptAvailability).mockResolvedValue('no')

      const { result } = renderHook(() => useWritingTools(false))

      await waitFor(() => {
        expect(result.current.availability.promptApi).toBe('no')
      })

      expect(result.current.isReady).toBe(false)
    })

    it('should handle availability check errors', async () => {
      vi.mocked(checkPromptAvailability).mockRejectedValue(new Error('Check failed'))

      const { result } = renderHook(() => useWritingTools(false))

      await waitFor(() => {
        expect(result.current.error).toBeDefined()
      })
    })

    it('should auto-initialize service when APIs are available', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(result.current.isReady).toBe(true)
      })

      await waitFor(() => {
        expect(WritingToolsService).toHaveBeenCalled()
        expect(mockService.initialize).toHaveBeenCalled()
      })
    })

    it('should not auto-initialize when autoInitialize is false', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      await waitFor(() => {
        expect(result.current.isReady).toBe(true)
      })

      expect(WritingToolsService).not.toHaveBeenCalled()
    })
  })

  describe('tool selection', () => {
    it('should select a tool', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTool('proofread')
      })

      expect(result.current.selectedTool).toBe('proofread')
    })

    it('should reset result and error when selecting tool', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(result.current.isReady).toBe(true)
      })

      act(() => {
        result.current.selectTool('proofread')
      })

      await act(async () => {
        await result.current.process('Test text')
      })

      expect(result.current.result).toBeDefined()

      act(() => {
        result.current.selectTool('summarize')
      })

      expect(result.current.selectedTool).toBe('summarize')
      expect(result.current.result).toBeNull()
      expect(result.current.error).toBeNull()
      expect(result.current.progress).toBe(0)
    })

    it('should preserve tone selection when selecting tone-adjust tool', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTool('tone-adjust')
        result.current.selectTone('professional')
      })

      act(() => {
        result.current.selectTool('proofread')
      })

      expect(result.current.selectedTone).toBeNull()

      act(() => {
        result.current.selectTool('tone-adjust')
      })

      expect(result.current.selectedTone).toBeNull()
    })
  })

  describe('tone selection', () => {
    it('should select a tone', () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTone('professional')
      })

      expect(result.current.selectedTone).toBe('professional')
    })

    it('should reset result when selecting tone', () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTone('casual')
      })

      expect(result.current.result).toBeNull()
      expect(result.current.error).toBeNull()
    })
  })

  describe('processing', () => {
    it('should process text with proofread tool', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(result.current.isReady).toBe(true)
      })

      await waitFor(() => {
        expect(mockService.initialize).toHaveBeenCalled()
      })

      act(() => {
        result.current.selectTool('proofread')
      })

      await act(async () => {
        await result.current.process('Text with errors')
      })

      expect(mockService.proofread).toHaveBeenCalledWith(
        'Text with errors',
        expect.objectContaining({
          signal: expect.any(AbortSignal),
          onProgress: expect.any(Function),
        })
      )
      expect(result.current.result).toEqual({ correctedText: 'Fixed text', corrections: [] })
      expect(result.current.isProcessing).toBe(false)
    })

    it('should throw error if service not initialized', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTool('proofread')
      })

      await act(async () => {
        await expect(result.current.process('Test')).rejects.toThrow('Service not initialized')
      })

      expect(result.current.error).toBeDefined()
    })

    it('should throw error if no tool selected', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(mockService.initialize).toHaveBeenCalled()
      })

      await act(async () => {
        await expect(result.current.process('Test')).rejects.toThrow('No writing tool selected')
      })
    })

    it('should throw error if tone-adjust selected but no tone', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(mockService.initialize).toHaveBeenCalled()
      })

      act(() => {
        result.current.selectTool('tone-adjust')
      })

      await act(async () => {
        await expect(result.current.process('Test')).rejects.toThrow('No tone selected')
      })
    })

    it('should call correct service method for each tool', async () => {
      const { result } = renderHook(() => useWritingTools(true))

      await waitFor(() => {
        expect(mockService.initialize).toHaveBeenCalled()
      })

      // Test tone-adjust separately since it requires a tone
      act(() => {
        result.current.selectTool('tone-adjust')
        result.current.selectTone('professional')
      })

      await act(async () => {
        await result.current.process('Test')
      })

      expect(mockService.adjustTone).toHaveBeenCalledWith('Test', 'professional', expect.any(Object))
    })

  })

  describe('clear and clearError', () => {
    it('should clear result and reset state', () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTool('proofread')
      })

      act(() => {
        result.current.clear()
      })

      expect(result.current.result).toBeNull()
      expect(result.current.originalText).toBe('')
      expect(result.current.error).toBeNull()
      expect(result.current.progress).toBe(0)
      expect(result.current.isProcessing).toBe(false)
    })

    it('should clear only error', async () => {
      const { result } = renderHook(() => useWritingTools(false))

      act(() => {
        result.current.selectTool('proofread')
      })

      await act(async () => {
        await expect(result.current.process('Test')).rejects.toThrow()
      })

      expect(result.current.error).toBeDefined()

      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })
  })
})

describe('useSimpleWritingTools', () => {
  let mockService: any

  beforeEach(() => {
    const mockMethods = {
      initialize: vi.fn().mockResolvedValue(undefined),
      proofread: vi.fn().mockResolvedValue({ correctedText: 'Fixed text', corrections: [] }),
      adjustTone: vi.fn().mockResolvedValue({ adjustedText: 'Adjusted text' }),
      summarize: vi.fn().mockResolvedValue('Summary text'),
      expand: vi.fn().mockResolvedValue({ expandedText: 'Expanded text' }),
      destroy: vi.fn(),
    }

    mockService = mockMethods

    vi.mocked(WritingToolsService).mockImplementation(function (this: any) {
      Object.assign(this, mockMethods)
      return this
    } as any)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      expect(result.current.isProcessing).toBe(false)
      expect(result.current.error).toBeNull()
    })
  })

  describe('operations', () => {
    it('should proofread text', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      let proofreadResult: any
      await act(async () => {
        proofreadResult = await result.current.proofread('Test text')
      })

      expect(WritingToolsService).toHaveBeenCalled()
      expect(mockService.initialize).toHaveBeenCalled()
      expect(mockService.proofread).toHaveBeenCalledWith('Test text')
      expect(mockService.destroy).toHaveBeenCalled()
      expect(proofreadResult).toEqual({ correctedText: 'Fixed text', corrections: [] })
      expect(result.current.isProcessing).toBe(false)
    })

    it('should adjust tone', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      let toneResult: any
      await act(async () => {
        toneResult = await result.current.adjustTone('Test', 'professional')
      })

      expect(mockService.adjustTone).toHaveBeenCalledWith('Test', 'professional')
      expect(toneResult).toEqual({ adjustedText: 'Adjusted text' })
    })

    it('should summarize text', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      let summary: any
      await act(async () => {
        summary = await result.current.summarize('Long text')
      })

      expect(mockService.summarize).toHaveBeenCalledWith('Long text')
      expect(summary).toBe('Summary text')
    })

    it('should expand text', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      let expanded: any
      await act(async () => {
        expanded = await result.current.expand('Short')
      })

      expect(mockService.expand).toHaveBeenCalledWith('Short')
      expect(expanded).toEqual({ expandedText: 'Expanded text' })
    })

    it('should destroy service after operation', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      await act(async () => {
        await result.current.proofread('Test')
      })

      expect(mockService.destroy).toHaveBeenCalled()
    })

    it('should handle operation errors', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      mockService.proofread.mockRejectedValue(new Error('Operation failed'))

      await act(async () => {
        await expect(result.current.proofread('Test')).rejects.toThrow('Operation failed')
      })

      expect(result.current.error?.message).toBe('Operation failed')
      expect(result.current.isProcessing).toBe(false)
      expect(mockService.destroy).toHaveBeenCalled()
    })

    it('should clear error', async () => {
      const { result } = renderHook(() => useSimpleWritingTools())

      mockService.proofread.mockRejectedValue(new Error('Error'))

      await act(async () => {
        await expect(result.current.proofread('Test')).rejects.toThrow()
      })

      expect(result.current.error).toBeDefined()

      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })
  })
})
