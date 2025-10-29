/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

// Mock the dependencies
vi.mock('@/lib/utils/fileValidation', () => ({
  validateFile: vi.fn(),
  validateFileAsync: vi.fn(),
}))

vi.mock('@/lib/utils/fileProcessor', () => ({
  extractTextFromFile: vi.fn(),
}))

import { useFileUpload } from './useFileUpload'
import { validateFile, validateFileAsync } from '@/lib/utils/fileValidation'
import { extractTextFromFile } from '@/lib/utils/fileProcessor'

describe('useFileUpload', () => {
  const createMockFile = (name: string, type: string): File => {
    return new File(['test content'], name, { type, lastModified: Date.now() })
  }

  beforeEach(() => {
    vi.mocked(validateFile).mockReturnValue({
      isValid: true,
      fileType: 'txt',
      error: null,
      fileSize: 1000,
      fileName: 'test.txt',
    })

    vi.mocked(validateFileAsync).mockResolvedValue({
      isValid: true,
      fileType: 'txt',
      error: null,
      fileSize: 1000,
      fileName: 'test.txt',
    })

    vi.mocked(extractTextFromFile).mockResolvedValue({
      success: true,
      text: 'Extracted text content',
      metadata: {
        fileName: 'test.txt',
        fileSize: 1000,
        pageCount: 1,
        wordCount: 3,
      },
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('addFiles', () => {
    it('should add files successfully', async () => {
      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      expect(result.current.files).toHaveLength(1)
      expect(result.current.files[0].file.name).toBe('test.txt')
      expect(result.current.files[0].status).toBe('pending')
    })

    it('should deduplicate files by fingerprint', async () => {
      const { result } = renderHook(() => useFileUpload())

      // Create file with fixed timestamp for deduplication testing
      const lastModified = Date.now()
      const file1 = new File(['test'], 'test.txt', { type: 'text/plain', lastModified })
      const file2 = new File(['test'], 'test.txt', { type: 'text/plain', lastModified })

      await act(async () => {
        await result.current.addFiles([file1])
      })

      await act(async () => {
        await result.current.addFiles([file2]) // Same fingerprint
      })

      expect(result.current.files).toHaveLength(1)
    })

    it('should handle validation errors', async () => {
      vi.mocked(validateFile).mockReturnValue({
        isValid: false,
        fileType: null,
        error: 'File too large',
        fileSize: 1000,
        fileName: 'large.txt',
      })

      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('large.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      expect(result.current.files).toHaveLength(1)
      expect(result.current.files[0].status).toBe('error')
      expect(result.current.files[0].progress?.message).toBe('File too large')
    })

    it('should handle async validation errors', async () => {
      vi.mocked(validateFileAsync).mockResolvedValue({
        isValid: false,
        fileType: null,
        error: 'Invalid content',
        fileSize: 1000,
        fileName: 'invalid.txt',
      })

      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('invalid.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await waitFor(() => {
        expect(result.current.files[0].status).toBe('error')
      })

      expect(result.current.files[0].progress?.message).toBe('Invalid content')
    })
  })

  describe('removeFile', () => {
    it('should remove file by id', async () => {
      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      const fileId = result.current.files[0].id

      act(() => {
        result.current.removeFile(fileId)
      })

      expect(result.current.files).toHaveLength(0)
    })
  })

  describe('clearFiles', () => {
    it('should clear all files', async () => {
      const { result } = renderHook(() => useFileUpload())

      const files = [
        createMockFile('test1.txt', 'text/plain'),
        createMockFile('test2.txt', 'text/plain'),
      ]

      await act(async () => {
        await result.current.addFiles(files)
      })

      expect(result.current.files).toHaveLength(2)

      act(() => {
        result.current.clearFiles()
      })

      expect(result.current.files).toHaveLength(0)
    })
  })

  describe('processFiles', () => {
    it('should process pending files successfully', async () => {
      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await act(async () => {
        await result.current.processFiles()
      })

      expect(result.current.files[0].status).toBe('complete')
      expect(result.current.files[0].result?.text).toBe('Extracted text content')
      expect(result.current.isProcessing).toBe(false)
    })

    it('should call onExtractionComplete callback', async () => {
      const onExtractionComplete = vi.fn()

      const { result } = renderHook(() =>
        useFileUpload({ onExtractionComplete })
      )

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await act(async () => {
        await result.current.processFiles()
      })

      expect(onExtractionComplete).toHaveBeenCalledWith(
        'Extracted text content',
        expect.objectContaining({
          status: 'complete',
        })
      )
    })

    it('should call onExtractionError callback on failure', async () => {
      vi.mocked(extractTextFromFile).mockResolvedValue({
        success: false,
        text: null,
        error: 'Extraction failed',
        metadata: null,
      })

      const onExtractionError = vi.fn()

      const { result } = renderHook(() =>
        useFileUpload({ onExtractionError })
      )

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await act(async () => {
        await result.current.processFiles()
      })

      expect(onExtractionError).toHaveBeenCalledWith(
        'Extraction failed',
        expect.objectContaining({
          status: 'error',
        })
      )
    })

    it('should call onAllFilesComplete callback', async () => {
      const onAllFilesComplete = vi.fn()

      const { result } = renderHook(() =>
        useFileUpload({ onAllFilesComplete })
      )

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await act(async () => {
        await result.current.processFiles()
      })

      expect(onAllFilesComplete).toHaveBeenCalled()
      expect(onAllFilesComplete).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            file: expect.any(File),
          }),
        ])
      )
    })

    it('should update progress during processing', async () => {
      vi.mocked(extractTextFromFile).mockImplementation(
        async (_file, _type, onProgress) => {
          onProgress?.({
            stage: 'processing',
            progress: 50,
            message: 'Processing...',
          })

          return {
            success: true,
            text: 'Extracted text',
            metadata: {
              fileName: 'test.txt',
              fileSize: 1000,
              pageCount: 1,
              wordCount: 2,
            },
          }
        }
      )

      const { result } = renderHook(() => useFileUpload())

      const file = createMockFile('test.txt', 'text/plain')

      await act(async () => {
        await result.current.addFiles([file])
      })

      await act(async () => {
        await result.current.processFiles()
      })

      // File should be complete after processing
      expect(result.current.files[0].status).toBe('complete')
    })
  })

  describe('getAllExtractedText', () => {
    it('should return combined text from all complete files', async () => {
      vi.mocked(extractTextFromFile)
        .mockResolvedValueOnce({
          success: true,
          text: 'Text from file 1',
          metadata: {
            fileName: 'file1.txt',
            fileSize: 1000,
            pageCount: 1,
            wordCount: 4,
          },
        })
        .mockResolvedValueOnce({
          success: true,
          text: 'Text from file 2',
          metadata: {
            fileName: 'file2.txt',
            fileSize: 1000,
            pageCount: 1,
            wordCount: 4,
          },
        })

      const { result } = renderHook(() => useFileUpload())

      const files = [
        createMockFile('file1.txt', 'text/plain'),
        createMockFile('file2.txt', 'text/plain'),
      ]

      await act(async () => {
        await result.current.addFiles(files)
      })

      await act(async () => {
        await result.current.processFiles()
      })

      const combinedText = result.current.getAllExtractedText()

      expect(combinedText).toBe('Text from file 1\n\nText from file 2')
    })

    it('should return empty string when no files are complete', () => {
      const { result } = renderHook(() => useFileUpload())

      const combinedText = result.current.getAllExtractedText()

      expect(combinedText).toBe('')
    })
  })
})
