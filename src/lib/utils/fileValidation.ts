/**
 * File validation utilities for file upload processing
 */

export type SupportedFileType = 'txt' | 'pdf' | 'docx'

export interface FileTypeInfo {
  extension: string
  mimeTypes: string[]
  displayName: string
  icon: string
}

export interface FileValidationResult {
  isValid: boolean
  error?: string
  fileType?: SupportedFileType
  fileName: string
  fileSize: number
}

/**
 * Maximum file size in bytes (10MB)
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

/**
 * Supported file types with their configurations
 */
export const SUPPORTED_FILE_TYPES: Record<SupportedFileType, FileTypeInfo> = {
  txt: {
    extension: '.txt',
    mimeTypes: ['text/plain'],
    displayName: 'Text File',
    icon: '📄',
  },
  pdf: {
    extension: '.pdf',
    mimeTypes: ['application/pdf'],
    displayName: 'PDF Document',
    icon: '📕',
  },
  docx: {
    extension: '.docx',
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    displayName: 'Word Document',
    icon: '📘',
  },
}

/**
 * Magic numbers (file signatures) for supported file types
 * Used to verify actual file content matches the claimed type
 */
const MAGIC_NUMBERS: Record<SupportedFileType, number[][]> = {
  // PDF files start with "%PDF-" (0x25 0x50 0x44 0x46)
  pdf: [[0x25, 0x50, 0x44, 0x46]],
  // DOCX files are ZIP archives starting with "PK" (0x50 0x4B)
  // followed by 0x03 0x04 for regular files
  docx: [[0x50, 0x4B, 0x03, 0x04], [0x50, 0x4B, 0x05, 0x06], [0x50, 0x4B, 0x07, 0x08]],
  // TXT files have no magic number, but we check for valid UTF-8 or ASCII
  txt: [],
}

/**
 * Read the first N bytes of a file
 */
const readFileHeader = async (file: File, bytesToRead: number): Promise<Uint8Array> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const slice = file.slice(0, bytesToRead)

    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result))
      } else {
        reject(new Error('Failed to read file header'))
      }
    }

    reader.onerror = () => reject(new Error('Failed to read file header'))
    reader.readAsArrayBuffer(slice)
  })
}

/**
 * Check if file header matches any of the magic numbers
 */
const matchesMagicNumber = (header: Uint8Array, magicNumbers: number[][]): boolean => {
  if (magicNumbers.length === 0) return true // No magic number required (e.g., TXT)

  return magicNumbers.some(magic => {
    if (header.length < magic.length) return false
    return magic.every((byte, index) => header[index] === byte)
  })
}

/**
 * Validate file content matches its claimed type using magic numbers
 */
export const validateFileContent = async (file: File, fileType: SupportedFileType): Promise<boolean> => {
  try {
    const magicNumbers = MAGIC_NUMBERS[fileType]

    // For TXT files, verify it's valid text (UTF-8 or ASCII)
    if (fileType === 'txt') {
      // Read first 512 bytes to check for binary content
      const header = await readFileHeader(file, Math.min(512, file.size))

      // Check for null bytes (indicator of binary content)
      const hasNullBytes = Array.from(header).some(byte => byte === 0)
      if (hasNullBytes) return false

      // Check if content is valid UTF-8
      const decoder = new TextDecoder('utf-8', { fatal: true })
      try {
        decoder.decode(header)
        return true
      } catch {
        return false
      }
    }

    // For other file types, check magic numbers
    const maxMagicLength = Math.max(...magicNumbers.map(m => m.length))
    const header = await readFileHeader(file, maxMagicLength)

    return matchesMagicNumber(header, magicNumbers)
  } catch (error) {
    console.error('File content validation failed:', error)
    return false
  }
}

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.')
  if (lastDotIndex === -1) return ''
  return filename.substring(lastDotIndex).toLowerCase()
}

/**
 * Detect file type from file object
 */
export const detectFileType = (file: File): SupportedFileType | null => {
  const extension = getFileExtension(file.name)

  // Check by extension first
  for (const [type, info] of Object.entries(SUPPORTED_FILE_TYPES)) {
    if (info.extension === extension) {
      return type as SupportedFileType
    }
  }

  // Fallback to MIME type check
  for (const [type, info] of Object.entries(SUPPORTED_FILE_TYPES)) {
    if (info.mimeTypes.includes(file.type)) {
      return type as SupportedFileType
    }
  }

  return null
}

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
}

/**
 * Validate file against all rules (synchronous validation)
 * Note: This performs basic validation. Use validateFileAsync for content validation.
 */
export const validateFile = (file: File): FileValidationResult => {
  const result: FileValidationResult = {
    isValid: false,
    fileName: file.name,
    fileSize: file.size,
  }

  // Check file size
  if (file.size === 0) {
    result.error = 'File is empty'
    return result
  }

  if (file.size > MAX_FILE_SIZE) {
    result.error = `File size exceeds maximum of ${formatFileSize(MAX_FILE_SIZE)} (current: ${formatFileSize(file.size)})`
    return result
  }

  // Check file type
  const fileType = detectFileType(file)
  if (!fileType) {
    const supportedExtensions = Object.values(SUPPORTED_FILE_TYPES)
      .map(info => info.extension.toUpperCase())
      .join(', ')
    result.error = `Unsupported file type. Please upload ${supportedExtensions} files only.`
    return result
  }

  // Basic validation passed
  result.isValid = true
  result.fileType = fileType
  return result
}

/**
 * Validate file against all rules including content validation (async)
 * This performs both basic validation and magic number verification
 */
export const validateFileAsync = async (file: File): Promise<FileValidationResult> => {
  // First perform basic validation
  const result = validateFile(file)

  if (!result.isValid || !result.fileType) {
    return result
  }

  // Perform content validation
  const isValidContent = await validateFileContent(file, result.fileType)

  if (!isValidContent) {
    result.isValid = false
    result.error = `File content does not match ${SUPPORTED_FILE_TYPES[result.fileType].displayName} format. The file may be corrupted or mislabeled.`
  }

  return result
}

/**
 * Validate multiple files
 */
export const validateFiles = (files: File[]): FileValidationResult[] => {
  return files.map(validateFile)
}

/**
 * Get accepted file types string for file input
 */
export const getAcceptedFileTypes = (): string => {
  return Object.values(SUPPORTED_FILE_TYPES)
    .flatMap(info => [info.extension, ...info.mimeTypes])
    .join(',')
}

/**
 * Get display string for supported formats
 */
export const getSupportedFormatsDisplay = (): string => {
  return Object.values(SUPPORTED_FILE_TYPES)
    .map(info => `${info.displayName} (${info.extension.toUpperCase()})`)
    .join(', ')
}
