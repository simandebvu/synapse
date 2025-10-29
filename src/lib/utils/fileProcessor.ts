/**
 * File processing utilities for extracting text from various file formats
 */

import * as pdfjsLib from 'pdfjs-dist'
import mammoth from 'mammoth'
import type { SupportedFileType } from './fileValidation'
import { loadPreferences } from '@/lib/storage/preferences'

/**
 * Configure PDF.js worker
 * Priority: Environment variable > Local worker > CDN fallback
 */
const getWorkerUrl = (): string => {
  // Check for environment variable configuration
  const envWorkerUrl = import.meta.env.VITE_PDFJS_WORKER_URL
  if (envWorkerUrl) {
    return envWorkerUrl
  }

  // Use local worker (served from public directory)
  // This is the default and most secure option
  if (import.meta.env.DEV) {
    // Development: use local file
    return '/pdf.worker.min.mjs'
  } else {
    // Production: use local file from build output
    return '/pdf.worker.min.mjs'
  }
}

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = getWorkerUrl()

/**
 * Setup PDF fonts based on user preference
 * Only loads external fonts if explicitly enabled by user
 * Exported for dynamic reconfiguration when preference changes
 */
export const setupPdfFonts = () => {
  if (typeof window === 'undefined') return

  const prefs = loadPreferences()

  // Only set CDN font URL if user has explicitly enabled it
  // Default is false for privacy (no external requests)
  if (prefs.useExternalPdfFonts) {
    ;(pdfjsLib as unknown as { GlobalWorkerOptions: { standardFontDataUrl?: string } })
      .GlobalWorkerOptions.standardFontDataUrl =
      `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/standard_fonts/`

    console.log('[PDF Fonts] External fonts enabled - will load from CDN if needed')
  } else {
    // When disabled, clear the font URL and use fallback fonts
    ;(pdfjsLib as unknown as { GlobalWorkerOptions: { standardFontDataUrl?: string } })
      .GlobalWorkerOptions.standardFontDataUrl = undefined

    console.log('[PDF Fonts] External fonts disabled - using fallback fonts for privacy')
  }
}

// Initialize PDF fonts based on user preference
setupPdfFonts()

export interface ExtractionProgress {
  stage: 'reading' | 'parsing' | 'extracting' | 'complete' | 'error'
  progress: number // 0-100
  message: string
}

export interface ExtractionResult {
  text: string
  success: boolean
  error?: string
  extractionTime: number // in milliseconds
}

export type ProgressCallback = (progress: ExtractionProgress) => void

/**
 * Base extraction timeout in milliseconds (5 seconds for files up to 1MB)
 * Scales with file size for larger files
 */
const BASE_EXTRACTION_TIME = 5000

/**
 * Additional time per MB for large files (2 seconds per MB after first MB)
 */
const TIME_PER_MB = 2000

/**
 * Calculate timeout based on file size
 */
const calculateTimeout = (fileSize: number): number => {
  const MB = 1024 * 1024
  const sizeMB = fileSize / MB

  if (sizeMB <= 1) {
    return BASE_EXTRACTION_TIME
  }

  // Add 2 seconds per MB after the first MB
  const additionalTime = (sizeMB - 1) * TIME_PER_MB
  return BASE_EXTRACTION_TIME + additionalTime
}

/**
 * Options for extraction
 */
export interface ExtractionOptions {
  signal?: AbortSignal
  maxRetries?: number
  retryDelay?: number
}

/**
 * Extract text from TXT file
 */
const extractFromTxt = async (
  file: File,
  onProgress?: ProgressCallback,
  options?: ExtractionOptions,
): Promise<ExtractionResult> => {
  const startTime = Date.now()

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    // Handle abort signal
    if (options?.signal) {
      if (options.signal.aborted) {
        reject(new Error('Extraction aborted'))
        return
      }

      options.signal.addEventListener('abort', () => {
        reader.abort()
        reject(new Error('Extraction aborted'))
      })
    }

    reader.onloadstart = () => {
      onProgress?.({
        stage: 'reading',
        progress: 0,
        message: 'Reading text file...',
      })
    }

    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        const progress = Math.round((event.loaded / event.total) * 100)
        onProgress?.({
          stage: 'reading',
          progress,
          message: `Reading text file... ${progress}%`,
        })
      }
    }

    reader.onload = () => {
      onProgress?.({
        stage: 'complete',
        progress: 100,
        message: 'Text extraction complete',
      })

      const text = reader.result as string
      const extractionTime = Date.now() - startTime

      resolve({
        text: text || '',
        success: true,
        extractionTime,
      })
    }

    reader.onerror = () => {
      resolve({
        text: '',
        success: false,
        error: 'Failed to read text file',
        extractionTime: Date.now() - startTime,
      })
    }

    reader.onabort = () => {
      reject(new Error('Text file reading was aborted'))
    }

    reader.readAsText(file)
  })
}

/**
 * Extract text from PDF file
 */
const extractFromPdf = async (
  file: File,
  onProgress?: ProgressCallback,
  options?: ExtractionOptions,
): Promise<ExtractionResult> => {
  const startTime = Date.now()
  let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null

  try {
    // Check if already aborted
    if (options?.signal?.aborted) {
      throw new Error('Extraction aborted')
    }

    onProgress?.({
      stage: 'reading',
      progress: 0,
      message: 'Reading PDF file...',
    })

    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer()

    // Check abort after async operation
    if (options?.signal?.aborted) {
      throw new Error('Extraction aborted')
    }

    onProgress?.({
      stage: 'parsing',
      progress: 20,
      message: 'Parsing PDF document...',
    })

    // Load PDF document
    loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })

    // Set up abort handler
    if (options?.signal) {
      options.signal.addEventListener('abort', () => {
        loadingTask?.destroy()
      })
    }

    const pdf = await loadingTask.promise

    onProgress?.({
      stage: 'extracting',
      progress: 40,
      message: `Extracting text from ${pdf.numPages} pages...`,
    })

    // Extract text from all pages
    const textPromises: Array<Promise<string>> = []
    for (let i = 1; i <= pdf.numPages; i++) {
      // Check abort before each page
      if (options?.signal?.aborted) {
        await pdf.destroy()
        throw new Error('Extraction aborted')
      }

      textPromises.push(
        pdf.getPage(i).then(async (page: pdfjsLib.PDFPageProxy) => {
          const textContent = await page.getTextContent()
          return textContent.items
            .map((item: unknown) => {
              // Type guard for text items - items can be TextItem or TextMarkedContent
              if (
                typeof item === 'object' &&
                item !== null &&
                'str' in item &&
                typeof (item as { str: unknown }).str === 'string'
              ) {
                return (item as { str: string }).str
              }
              return ''
            })
            .join(' ')
        }),
      )

      // Update progress
      const progress = 40 + Math.round((i / pdf.numPages) * 50)
      onProgress?.({
        stage: 'extracting',
        progress,
        message: `Extracting text from page ${i} of ${pdf.numPages}...`,
      })
    }

    const pages = await Promise.all(textPromises)
    const text = pages.join('\n\n')

    // Clean up PDF document
    await pdf.destroy()

    onProgress?.({
      stage: 'complete',
      progress: 100,
      message: 'PDF extraction complete',
    })

    const extractionTime = Date.now() - startTime

    console.log(`[PDF Extraction] Completed in ${extractionTime}ms for ${file.name}`)

    return {
      text,
      success: true,
      extractionTime,
    }
  } catch (error) {
    const extractionTime = Date.now() - startTime

    // Clean up loading task if it exists
    if (loadingTask) {
      try {
        await loadingTask.destroy()
      } catch (cleanupError) {
        console.error('[PDF Extraction] Cleanup error:', cleanupError)
      }
    }

    const errorMessage =
      error instanceof Error ? error.message : 'Failed to extract text from PDF'

    console.error(`[PDF Extraction] Failed after ${extractionTime}ms for ${file.name}:`, errorMessage)

    onProgress?.({
      stage: 'error',
      progress: 0,
      message: errorMessage,
    })

    return {
      text: '',
      success: false,
      error: errorMessage,
      extractionTime,
    }
  }
}

/**
 * Extract text from DOCX file
 */
const extractFromDocx = async (
  file: File,
  onProgress?: ProgressCallback,
  options?: ExtractionOptions,
): Promise<ExtractionResult> => {
  const startTime = Date.now()

  try {
    // Check if already aborted
    if (options?.signal?.aborted) {
      throw new Error('Extraction aborted')
    }

    onProgress?.({
      stage: 'reading',
      progress: 0,
      message: 'Reading Word document...',
    })

    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer()

    // Check abort after async operation
    if (options?.signal?.aborted) {
      throw new Error('Extraction aborted')
    }

    onProgress?.({
      stage: 'parsing',
      progress: 30,
      message: 'Parsing Word document...',
    })

    // Extract text using mammoth
    const result = await mammoth.extractRawText({ arrayBuffer })

    // Check abort after async operation
    if (options?.signal?.aborted) {
      throw new Error('Extraction aborted')
    }

    onProgress?.({
      stage: 'extracting',
      progress: 70,
      message: 'Extracting text...',
    })

    onProgress?.({
      stage: 'complete',
      progress: 100,
      message: 'Word document extraction complete',
    })

    const extractionTime = Date.now() - startTime

    console.log(`[DOCX Extraction] Completed in ${extractionTime}ms for ${file.name}`)

    return {
      text: result.value || '',
      success: true,
      extractionTime,
    }
  } catch (error) {
    const extractionTime = Date.now() - startTime
    const errorMessage =
      error instanceof Error
        ? error.message
        : 'Failed to extract text from Word document'

    console.error(`[DOCX Extraction] Failed after ${extractionTime}ms for ${file.name}:`, errorMessage)

    onProgress?.({
      stage: 'error',
      progress: 0,
      message: errorMessage,
    })

    return {
      text: '',
      success: false,
      error: errorMessage,
      extractionTime,
    }
  }
}

/**
 * Sleep utility for retry delays
 */
const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Check if error is retryable
 */
const isRetryableError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false

  const message = error.message.toLowerCase()

  // Don't retry aborts or timeouts
  if (message.includes('abort') || message.includes('timeout')) {
    return false
  }

  // Retry network errors, temporary failures, etc.
  return message.includes('network') ||
    message.includes('failed to fetch') ||
    message.includes('temporarily')
}

/**
 * Extract text from file with timeout and retry logic
 */
export const extractTextFromFile = async (
  file: File,
  fileType: SupportedFileType,
  onProgress?: ProgressCallback,
  options?: ExtractionOptions,
): Promise<ExtractionResult> => {
  const maxRetries = options?.maxRetries ?? 2
  const retryDelay = options?.retryDelay ?? 1000
  const timeout = calculateTimeout(file.size)

  let lastError: Error | null = null

  // Retry loop
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const isRetry = attempt > 0

    if (isRetry) {
      console.log(`[File Extraction] Retry attempt ${attempt} for ${file.name}`)
      onProgress?.({
        stage: 'reading',
        progress: 0,
        message: `Retrying extraction (attempt ${attempt + 1}/${maxRetries + 1})...`,
      })

      // Wait before retrying
      await sleep(retryDelay * attempt)
    }

    try {
      // Create AbortController for this attempt
      const controller = new AbortController()
      const attemptOptions: ExtractionOptions = {
        ...options,
        signal: controller.signal,
      }

      // Create timeout promise
      const timeoutPromise = new Promise<ExtractionResult>((resolve) => {
        setTimeout(() => {
          controller.abort() // Abort the extraction

          onProgress?.({
            stage: 'error',
            progress: 0,
            message: `Extraction timeout - processing took longer than ${timeout / 1000} seconds`,
          })

          resolve({
            text: '',
            success: false,
            error: `Extraction timeout: Processing took longer than ${timeout / 1000} seconds`,
            extractionTime: timeout,
          })
        }, timeout)
      })

      // Create extraction promise based on file type
      let extractionPromise: Promise<ExtractionResult>

      switch (fileType) {
        case 'txt':
          extractionPromise = extractFromTxt(file, onProgress, attemptOptions)
          break
        case 'pdf':
          extractionPromise = extractFromPdf(file, onProgress, attemptOptions)
          break
        case 'docx':
          extractionPromise = extractFromDocx(file, onProgress, attemptOptions)
          break
        default:
          return {
            text: '',
            success: false,
            error: `Unsupported file type: ${fileType}`,
            extractionTime: 0,
          }
      }

      // Race between extraction and timeout
      const result = await Promise.race([extractionPromise, timeoutPromise])

      // If successful, return immediately
      if (result.success) {
        if (isRetry) {
          console.log(`[File Extraction] Retry successful for ${file.name}`)
        }
        return result
      }

      // If failed, check if we should retry
      lastError = new Error(result.error || 'Extraction failed')
      if (attempt < maxRetries && result.error && isRetryableError(lastError)) {
        continue
      }

      return result
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error')

      // Check if we should retry
      if (attempt < maxRetries && isRetryableError(error)) {
        continue
      }

      // No more retries, return error
      console.error(`[File Extraction] Failed after ${attempt + 1} attempts for ${file.name}:`, lastError)

      return {
        text: '',
        success: false,
        error: lastError.message,
        extractionTime: 0,
      }
    }
  }

  // Shouldn't reach here, but just in case
  return {
    text: '',
    success: false,
    error: lastError?.message || 'Extraction failed after all retries',
    extractionTime: 0,
  }
}

/**
 * Check if extraction is taking too long (approaching timeout)
 */
export const isApproachingTimeout = (elapsedTime: number, fileSize: number): boolean => {
  const timeout = calculateTimeout(fileSize)
  return elapsedTime > timeout * 0.8 // 80% of max time
}
