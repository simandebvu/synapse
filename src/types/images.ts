import type { SupportedImageType } from '@/lib/utils/imageValidation'

export type ImageSource = 'file' | 'url'

export interface UploadedImage {
  /**
   * Unique identifier for the image item
   */
  id: string

  /**
   * Display name (filename or derived from URL)
   */
  name: string

  /**
   * Image size in bytes (0 if unknown for URL-only images)
   */
  size: number

  /**
   * MIME type associated with the image
   */
  mimeType: string

  /**
   * Source category
   */
  source: ImageSource

  /**
   * Data URL used for preview rendering
   */
  previewUrl: string

  /**
   * Original remote URL (for URL-sourced images)
   */
  originalUrl?: string

  /**
   * Original File object (for local uploads)
   */
  file?: File

  /**
   * Detected image format
   */
  imageType?: SupportedImageType

  /**
   * Cached intrinsic width (pixels)
   */
  width?: number

  /**
   * Cached intrinsic height (pixels)
   */
  height?: number

  /**
   * Timestamp when the image was added
   */
  addedAt: number
}
