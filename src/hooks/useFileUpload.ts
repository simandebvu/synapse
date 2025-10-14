/**
 * Custom hook for managing file upload and text extraction
 */

import { useState, useCallback } from 'react'
import {
  validateFile,
  validateFileAsync,
  type FileValidationResult,
  type SupportedFileType,
} from '@/lib/utils/fileValidation'
import {
  extractTextFromFile,
  type ExtractionProgress,
  type ExtractionResult,
} from '@/lib/utils/fileProcessor'

export interface UploadedFile {
  id: string
  file: File
  validation: FileValidationResult
  status: 'pending' | 'processing' | 'complete' | 'error'
  progress: ExtractionProgress | null
  result: ExtractionResult | null
}

export interface UseFileUploadOptions {
  onExtractionComplete?: (text: string, file: UploadedFile) => void
  onExtractionError?: (error: string, file: UploadedFile) => void
  onAllFilesComplete?: (files: UploadedFile[]) => void
}

export interface UseFileUploadReturn {
  files: UploadedFile[]
  isProcessing: boolean
  addFiles: (fileList: FileList | File[]) => void
  removeFile: (fileId: string) => void
  clearFiles: () => void
  processFiles: () => Promise<void>
  getAllExtractedText: () => string
}

/**
 * Generate unique ID for file
 */
const generateFileId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Generate file fingerprint for deduplication
 * Uses file name, size, and last modified date
 */
const getFileFingerprint = (file: File): string => {
  return `${file.name}-${file.size}-${file.lastModified}`
}

export const useFileUpload = ({
  onExtractionComplete,
  onExtractionError,
  onAllFilesComplete,
}: UseFileUploadOptions = {}): UseFileUploadReturn => {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  /**
   * Add files to upload queue with deduplication and async validation
   */
  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const fileArray = Array.from(fileList)

    // Get fingerprints of existing files for deduplication
    const existingFingerprints = new Set(files.map(f => getFileFingerprint(f.file)))

    // Filter out duplicates
    const newUniqueFiles = fileArray.filter(file => {
      const fingerprint = getFileFingerprint(file)
      return !existingFingerprints.has(fingerprint)
    })

    if (newUniqueFiles.length < fileArray.length) {
      const skippedCount = fileArray.length - newUniqueFiles.length
      console.log(`Skipped ${skippedCount} duplicate file(s)`)
    }

    // Perform basic validation synchronously for immediate UI feedback
    const filesWithBasicValidation: UploadedFile[] = newUniqueFiles.map((file) => {
      const validation = validateFile(file)

      return {
        id: generateFileId(),
        file,
        validation,
        status: validation.isValid ? 'pending' : 'error',
        progress: validation.isValid
          ? null
          : {
              stage: 'error' as const,
              progress: 0,
              message: validation.error || 'Validation failed',
            },
        result: null,
      }
    })

    // Add files to state immediately
    setFiles((prev) => [...prev, ...filesWithBasicValidation])

    // Perform async content validation in background
    filesWithBasicValidation.forEach(async (uploadedFile) => {
      if (uploadedFile.validation.isValid && uploadedFile.validation.fileType) {
        const asyncValidation = await validateFileAsync(uploadedFile.file)

        if (!asyncValidation.isValid) {
          // Update file with validation error
          setFiles((prev) =>
            prev.map((f) =>
              f.id === uploadedFile.id
                ? {
                    ...f,
                    validation: asyncValidation,
                    status: 'error' as const,
                    progress: {
                      stage: 'error' as const,
                      progress: 0,
                      message: asyncValidation.error || 'Content validation failed',
                    },
                  }
                : f
            )
          )
        }
      }
    })
  }, [files])

  /**
   * Remove file from list
   */
  const removeFile = useCallback((fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
  }, [])

  /**
   * Clear all files
   */
  const clearFiles = useCallback(() => {
    setFiles([])
  }, [])

  /**
   * Process single file
   */
  const processSingleFile = useCallback(
    async (uploadedFile: UploadedFile): Promise<UploadedFile> => {
      // Skip if validation failed
      if (!uploadedFile.validation.isValid || !uploadedFile.validation.fileType) {
        return uploadedFile
      }

      // Update status to processing
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id ? { ...f, status: 'processing' as const } : f,
        ),
      )

      // Progress callback
      const onProgress = (progress: ExtractionProgress) => {
        setFiles((prev) =>
          prev.map((f) => (f.id === uploadedFile.id ? { ...f, progress } : f)),
        )
      }

      // Extract text with retry support
      const result = await extractTextFromFile(
        uploadedFile.file,
        uploadedFile.validation.fileType as SupportedFileType,
        onProgress,
        {
          maxRetries: 2,
          retryDelay: 1000,
        },
      )

      // Create updated file object with the result
      const updatedFile: UploadedFile = {
        ...uploadedFile,
        status: result.success ? 'complete' : 'error',
        result,
        progress: {
          stage: result.success ? 'complete' : 'error',
          progress: result.success ? 100 : 0,
          message: result.success
            ? 'Extraction complete'
            : result.error || 'Extraction failed',
        },
      }

      // Update state with the complete updated file
      setFiles((prev) =>
        prev.map((f) => (f.id === uploadedFile.id ? updatedFile : f)),
      )

      // Call callbacks AFTER state is updated to avoid race conditions
      // Pass the extracted text directly to avoid relying on state timing
      if (result.success && result.text) {
        onExtractionComplete?.(result.text, updatedFile)
      } else if (!result.success) {
        onExtractionError?.(
          result.error || 'Extraction failed',
          updatedFile,
        )
      }

      return updatedFile
    },
    [onExtractionComplete, onExtractionError],
  )

  /**
   * Process all pending files
   */
  const processFiles = useCallback(async () => {
    const pendingFiles = files.filter((f) => f.status === 'pending')

    if (pendingFiles.length === 0) {
      return
    }

    setIsProcessing(true)

    try {
      // Process files sequentially to avoid overwhelming the browser
      const processedFiles: UploadedFile[] = []
      for (const file of pendingFiles) {
        const result = await processSingleFile(file)
        processedFiles.push(result)
      }

      // Call completion callback with all files
      onAllFilesComplete?.(files)
    } finally {
      setIsProcessing(false)
    }
  }, [files, processSingleFile, onAllFilesComplete])

  /**
   * Get all extracted text combined
   */
  const getAllExtractedText = useCallback((): string => {
    return files
      .filter((f) => f.status === 'complete' && f.result?.text)
      .map((f) => f.result!.text)
      .join('\n\n')
  }, [files])

  return {
    files,
    isProcessing,
    addFiles,
    removeFile,
    clearFiles,
    processFiles,
    getAllExtractedText,
  }
}
