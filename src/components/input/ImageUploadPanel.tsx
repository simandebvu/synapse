import { useCallback, useMemo, useRef, useState } from 'react'
import {
  MAX_IMAGE_FILE_SIZE,
  SUPPORTED_IMAGE_TYPES,
  getAcceptedImageMimeTypes,
  getSupportedImageFormatsDisplay,
  getImageFingerprint,
  validateImageFile,
  validateImageUrl,
  type SupportedImageType,
} from '@/lib/utils/imageValidation'
import { formatFileSize } from '@/lib/utils/fileValidation'
import type { UploadedImage } from '@/types/images'

interface ImageUploadPanelProps {
  images: UploadedImage[]
  onImagesChange: (images: UploadedImage[]) => void
  disabled?: boolean
  maxImages?: number
}

type FeedbackType = 'info' | 'error'

const generateImageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${Date.now()}-${crypto.randomUUID()}`
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

const getImageMetadata = async (src: string): Promise<Pick<UploadedImage, 'width' | 'height'>> => {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      resolve({ width: image.naturalWidth || image.width, height: image.naturalHeight || image.height })
    }
    image.onerror = () => resolve({})
    image.src = src
  })
}

const readFileAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Unable to read image file'))
      }
    }
    reader.onerror = () => reject(new Error('Unable to read image file'))
    reader.readAsDataURL(file)
  })
}

const getMimeTypeFallback = (type: SupportedImageType | undefined): string => {
  if (!type) {
    return 'image/*'
  }
  const info = SUPPORTED_IMAGE_TYPES[type]
  return info?.mimeTypes[0] ?? 'image/*'
}

const getNameFromUrl = (url: string, fallback = 'remote-image'): string => {
  try {
    const parsed = new URL(url)
    const pathname = parsed.pathname.split('/').filter(Boolean).pop()
    if (!pathname) {
      return `${fallback}.${parsed.searchParams.get('format') || 'png'}`
    }
    const clean = pathname.split(/[?#]/)[0]
    return clean || fallback
  } catch {
    return fallback
  }
}

export const ImageUploadPanel = ({
  images,
  onImagesChange,
  disabled = false,
  maxImages,
}: ImageUploadPanelProps) => {
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('info')
  const [urlInput, setUrlInput] = useState('')
  const [urlError, setUrlError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const remainingSlots = useMemo(() => {
    if (typeof maxImages !== 'number') {
      return Infinity
    }
    return Math.max(maxImages - images.length, 0)
  }, [images.length, maxImages])

  const setStatus = useCallback((message: string | null, type: FeedbackType = 'info') => {
    setFeedback(message)
    setFeedbackType(type)
  }, [])

  const appendImages = useCallback(
    (newImages: UploadedImage[]) => {
      if (!newImages.length) {
        return
      }
      onImagesChange([...images, ...newImages])
    },
    [images, onImagesChange],
  )

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      if (disabled) {
        return
      }

      const files = Array.from(fileList)
      if (files.length === 0) {
        return
      }

      if (remainingSlots !== Infinity && remainingSlots <= 0) {
        setStatus('Image limit reached', 'error')
        return
      }

      setIsProcessing(true)
      setStatus(null)

      const existingFingerprints = new Set(
        images
          .filter((item) => item.file)
          .map((item) => getImageFingerprint(item.file as File)),
      )

      const added: UploadedImage[] = []
      const errors: string[] = []

      for (const file of files) {
        if (remainingSlots !== Infinity && added.length >= remainingSlots) {
          errors.push('Image limit reached')
          break
        }

        const fingerprint = getImageFingerprint(file)
        if (existingFingerprints.has(fingerprint)) {
          errors.push(`Skipped duplicate: ${file.name}`)
          continue
        }

        const validation = validateImageFile(file)
        if (!validation.isValid) {
          errors.push(`${file.name}: ${validation.error ?? 'Invalid image file'}`)
          continue
        }

        try {
          const dataUrl = await readFileAsDataURL(file)
          const metadata = await getImageMetadata(dataUrl)

          added.push({
            id: generateImageId(),
            name: file.name,
            size: file.size,
            mimeType: file.type || getMimeTypeFallback(validation.imageType),
            source: 'file',
            previewUrl: dataUrl,
            file,
            imageType: validation.imageType,
            width: metadata.width,
            height: metadata.height,
            addedAt: Date.now(),
          })
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Failed to process image file'
          errors.push(`${file.name}: ${message}`)
        }
      }

      if (added.length) {
        appendImages(added)
        setStatus(
          `${added.length} image${added.length > 1 ? 's' : ''} added successfully`,
          'info',
        )
      }

      if (errors.length) {
        setStatus(errors.join('\n'), 'error')
      }

      setIsProcessing(false)
    },
    [appendImages, disabled, images, remainingSlots, setStatus],
  )

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.stopPropagation()
      setIsDragging(false)

      if (disabled) {
        return
      }

      const { files } = event.dataTransfer
      if (files && files.length > 0) {
        void handleFilesSelected(files)
      }
    },
    [disabled, handleFilesSelected],
  )

  const handleDragEnter = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!disabled) {
      setIsDragging(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const { files } = event.target
      if (files && files.length > 0) {
        void handleFilesSelected(files)
      }
      event.target.value = ''
    },
    [handleFilesSelected],
  )

  const handleBrowseClick = useCallback(() => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }, [disabled])

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        handleBrowseClick()
      }
    },
    [handleBrowseClick],
  )

  const handleRemoveImage = useCallback(
    (imageId: string) => {
      const updated = images.filter((image) => image.id !== imageId)
      onImagesChange(updated)
    },
    [images, onImagesChange],
  )

  const handleClear = useCallback(() => {
    onImagesChange([])
    setStatus(null)
  }, [onImagesChange, setStatus])

  const handleUrlSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()

      if (disabled) {
        return
      }

      const url = urlInput.trim()
      if (!url) {
        setUrlError('Please enter an image URL')
        return
      }

      setUrlError(null)
      setStatus(null)

      const validation = validateImageUrl(url)
      if (!validation.isValid) {
        setUrlError(validation.error ?? 'Invalid image URL')
        return
      }

      if (images.some((image) => image.originalUrl === url)) {
        setUrlError('This image URL has already been added')
        return
      }

      const metadata = await getImageMetadata(url)

      const newImage: UploadedImage = {
        id: generateImageId(),
        name: getNameFromUrl(url),
        size: 0,
        mimeType: getMimeTypeFallback(validation.imageType),
        source: 'url',
        previewUrl: url,
        originalUrl: url,
        imageType: validation.imageType,
        width: metadata.width,
        height: metadata.height,
        addedAt: Date.now(),
      }

      appendImages([newImage])
      setUrlInput('')
      setStatus('Image URL added', 'info')
    },
    [appendImages, disabled, images, setStatus, urlInput],
  )

  const supportedFormats = useMemo(() => getSupportedImageFormatsDisplay(), [])

  return (
    <div className="space-y-6">
      <div
        className={`relative rounded-xl border-2 border-dashed transition ${
          isDragging
            ? 'border-primary-500 bg-primary-50'
            : 'border-neutral-300 bg-neutral-50'
        } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary-400 hover:bg-primary-50/60'}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleBrowseClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload images"
        aria-disabled={disabled}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={getAcceptedImageMimeTypes()}
          multiple
          onChange={handleFileInputChange}
          disabled={disabled}
          className="hidden"
          aria-hidden="true"
        />

        <div className="px-6 py-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
            <svg
              className="h-8 w-8 text-primary-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7a4 4 0 014-4h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 11l3 3 5-5"
              />
            </svg>
          </div>

          <div className="mb-2">
            <p className="text-base font-semibold text-neutral-900">
              {isDragging ? 'Drop images here' : 'Drag & drop images or click to browse'}
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              {remainingSlots !== Infinity
                ? `You can upload ${remainingSlots} more image${remainingSlots === 1 ? '' : 's'}`
                : 'PNG, JPG, GIF, WEBP supported'}
            </p>
          </div>

          <div className="mt-4 space-y-1 text-xs text-neutral-500">
            <p>
              <span className="font-medium">Supported formats:</span> {supportedFormats}
            </p>
            <p>
              <span className="font-medium">Maximum size:</span> {formatFileSize(MAX_IMAGE_FILE_SIZE)} per image
            </p>
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              handleBrowseClick()
            }}
            disabled={disabled}
            className="mt-6 rounded-xl border border-primary-600 bg-white px-4 py-2 text-sm font-semibold text-primary-600 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Browse images
          </button>
        </div>
        {isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/60">
            <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow">
              <svg
                className="h-4 w-4 animate-spin text-primary-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Processing images...
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleUrlSubmit}
        className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="image-url-input" className="text-sm font-semibold text-neutral-700">
            Add image from URL
          </label>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="image-url-input"
              type="url"
              value={urlInput}
              onChange={(event) => {
                setUrlInput(event.target.value)
                if (urlError) {
                  setUrlError(null)
                }
              }}
              placeholder="https://example.com/image.png"
              className={`flex-1 rounded-lg border px-3 py-2 text-sm transition focus:outline-none focus:ring-2 ${
                urlError
                  ? 'border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-200'
                  : 'border-neutral-300 focus:border-primary-400 focus:ring-primary-200'
              }`}
              disabled={disabled}
              aria-invalid={urlError ? 'true' : 'false'}
            />
            <button
              type="submit"
              disabled={disabled || !urlInput.trim()}
              className="flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add URL
            </button>
          </div>
        </div>
        {urlError && (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {urlError}
          </p>
        )}
      </form>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedbackType === 'error'
              ? 'border-red-200 bg-red-50 text-red-700 whitespace-pre-line'
              : 'border-green-200 bg-green-50 text-green-700'
          }`}
          role={feedbackType === 'error' ? 'alert' : 'status'}
        >
          {feedback}
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-800">
              {images.length} image{images.length === 1 ? '' : 's'} ready
            </h3>
            <button
              type="button"
              onClick={handleClear}
              className="text-sm text-neutral-500 hover:text-neutral-800"
            >
              Clear all
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {images.map((image) => (
              <figure
                key={image.id}
                className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm"
              >
                <div className="relative h-48 w-full bg-neutral-100">
                  <img
                    src={image.previewUrl}
                    alt={image.name}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(image.id)}
                    className="absolute right-2 top-2 rounded-full bg-white/80 p-1.5 text-neutral-500 shadow transition hover:bg-white hover:text-neutral-800"
                    aria-label={`Remove ${image.name}`}
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <figcaption className="space-y-2 p-4">
                  <div className="truncate text-sm font-semibold text-neutral-900" title={image.name}>
                    {image.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
                    {image.imageType && (
                      <span className="rounded-full bg-neutral-100 px-2 py-1 font-medium uppercase tracking-wide">
                        {SUPPORTED_IMAGE_TYPES[image.imageType]?.label ?? image.imageType}
                      </span>
                    )}
                    {image.size > 0 && <span>{formatFileSize(image.size)}</span>}
                    {image.width && image.height && (
                      <span>
                        {image.width} × {image.height}px
                      </span>
                    )}
                    {image.source === 'url' && <span>External URL</span>}
                  </div>
                  {image.originalUrl && (
                    <a
                      href={image.originalUrl}
                      className="block truncate text-xs text-primary-600 hover:text-primary-800"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {image.originalUrl}
                    </a>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
