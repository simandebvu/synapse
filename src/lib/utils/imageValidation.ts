import { formatFileSize, getFileExtension } from '@/lib/utils/fileValidation'

export type SupportedImageType = 'png' | 'jpg' | 'gif' | 'webp'

export interface ImageTypeInfo {
  label: string
  extensions: string[]
  mimeTypes: string[]
}

export interface ImageValidationResult {
  isValid: boolean
  error?: string
  imageType?: SupportedImageType
}

export const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export const SUPPORTED_IMAGE_TYPES: Record<SupportedImageType, ImageTypeInfo> = {
  png: {
    label: 'PNG',
    extensions: ['.png'],
    mimeTypes: ['image/png'],
  },
  jpg: {
    label: 'JPG',
    extensions: ['.jpg', '.jpeg'],
    mimeTypes: ['image/jpeg'],
  },
  gif: {
    label: 'GIF',
    extensions: ['.gif'],
    mimeTypes: ['image/gif'],
  },
  webp: {
    label: 'WEBP',
    extensions: ['.webp'],
    mimeTypes: ['image/webp'],
  },
}

const ACCEPTED_MIME_TYPES = Object.values(SUPPORTED_IMAGE_TYPES).flatMap(
  (type) => type.mimeTypes,
)

const ACCEPTED_EXTENSIONS = Object.values(SUPPORTED_IMAGE_TYPES).flatMap(
  (type) => type.extensions,
)

/**
 * Return the value for the file input `accept` attribute
 */
export const getAcceptedImageMimeTypes = (): string => {
  return ACCEPTED_MIME_TYPES.join(',')
}

/**
 * Return a human readable list of supported image formats
 */
export const getSupportedImageFormatsDisplay = (): string => {
  return Object.values(SUPPORTED_IMAGE_TYPES)
    .map((type) => type.label)
    .join(', ')
}

/**
 * Detect supported image type from extension or MIME type
 */
export const detectImageType = (file: File): SupportedImageType | null => {
  const extension = getFileExtension(file.name)
  if (extension) {
    const ext = extension.toLowerCase()
    const match = Object.entries(SUPPORTED_IMAGE_TYPES).find(([, info]) =>
      info.extensions.includes(ext),
    )
    if (match) {
      return match[0] as SupportedImageType
    }
  }

  if (file.type) {
    const match = Object.entries(SUPPORTED_IMAGE_TYPES).find(([, info]) =>
      info.mimeTypes.includes(file.type),
    )
    if (match) {
      return match[0] as SupportedImageType
    }
  }

  return null
}

/**
 * Validate an image file for size and type support
 */
export const validateImageFile = (file: File): ImageValidationResult => {
  if (file.size === 0) {
    return {
      isValid: false,
      error: 'Image file is empty',
    }
  }

  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return {
      isValid: false,
      error: `Image exceeds ${formatFileSize(MAX_IMAGE_FILE_SIZE)} limit`,
    }
  }

  const imageType = detectImageType(file)
  if (!imageType) {
    return {
      isValid: false,
      error: 'Unsupported image format',
    }
  }

  return {
    isValid: true,
    imageType,
  }
}

const normalizeExtension = (value: string): string => {
  const trimmed = value.toLowerCase().trim()
  if (!trimmed.startsWith('.')) {
    return `.${trimmed}`
  }
  return trimmed
}

const getExtensionFromUrlPath = (path: string): string => {
  const cleanPath = path.split('?')[0]?.split('#')[0] ?? path
  const lastDot = cleanPath.lastIndexOf('.')
  if (lastDot === -1) {
    return ''
  }
  return cleanPath.substring(lastDot).toLowerCase()
}

/**
 * Validate an image URL (supports http(s) and data URLs)
 */
export const validateImageUrl = (value: string): ImageValidationResult => {
  const url = value.trim()
  if (!url) {
    return {
      isValid: false,
      error: 'Please enter an image URL',
    }
  }

  if (url.startsWith('data:')) {
    const matches = /^data:(image\/[a-zA-Z+.-]+);base64,/.exec(url)
    if (!matches) {
      return {
        isValid: false,
        error: 'Invalid data URL format',
      }
    }

    const mimeType = matches[1].toLowerCase()
    const typeEntry = Object.entries(SUPPORTED_IMAGE_TYPES).find(([, info]) =>
      info.mimeTypes.includes(mimeType),
    )

    if (!typeEntry) {
      return {
        isValid: false,
        error: 'Unsupported image format in data URL',
      }
    }

    return {
      isValid: true,
      imageType: typeEntry[0] as SupportedImageType,
    }
  }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return {
      isValid: false,
      error: 'Please enter a valid URL',
    }
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return {
      isValid: false,
      error: 'Only HTTP(S) URLs are supported',
    }
  }

  const extension = getExtensionFromUrlPath(parsed.pathname)
  if (!extension) {
    return {
      isValid: false,
      error: 'URL must point to an image file',
    }
  }

  const normalized = normalizeExtension(extension)
  if (!ACCEPTED_EXTENSIONS.includes(normalized)) {
    return {
      isValid: false,
      error: 'Unsupported image format',
    }
  }

  const entry = Object.entries(SUPPORTED_IMAGE_TYPES).find(([, info]) =>
    info.extensions.includes(normalized),
  )

  return entry
    ? {
        isValid: true,
        imageType: entry[0] as SupportedImageType,
      }
    : {
        isValid: false,
        error: 'Unsupported image format',
      }
}

/**
 * Create a deterministic fingerprint for the image file (deduplication)
 */
export const getImageFingerprint = (file: File): string => {
  return `${file.name}-${file.size}-${file.lastModified}`
}
