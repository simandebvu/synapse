import { useState } from 'react'
import type { ExtractedContent as ExtractedContentType } from '@/lib/content-extraction'

export interface ExtractedContentProps {
  /**
   * Extracted content to display
   */
  content: ExtractedContentType

  /**
   * Callback when clear button is clicked
   */
  onClear?: () => void

  /**
   * Callback when process with AI button is clicked
   */
  onProcessWithAI?: () => void
}

/**
 * Display component for extracted article content
 */
export const ExtractedContent = ({ content, onClear, onProcessWithAI }: ExtractedContentProps) => {
  const [showImages, setShowImages] = useState(true)

  const { title, metadata, images, textContent } = content

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <span className="inline-block rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700">
            Article extracted
          </span>
        </div>
        <div className="flex gap-2">
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
              aria-label="Clear content"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Article metadata */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-neutral-900">{title}</h2>

        {metadata.byline && (
          <p className="mt-2 text-sm text-neutral-600">By {metadata.byline}</p>
        )}

        {metadata.excerpt && (
          <p className="mt-3 text-sm leading-relaxed text-neutral-700">{metadata.excerpt}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            <span>{metadata.wordCount.toLocaleString()} words</span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{metadata.readingTimeMinutes} min read</span>
          </div>
          {images.length > 0 && (
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>{images.length} image{images.length !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>
      </div>

      {/* Images */}
      {images.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-neutral-900">Extracted Images</h3>
            <button
              type="button"
              onClick={() => setShowImages(!showImages)}
              className="text-sm font-semibold text-primary-600 transition hover:text-primary-700"
            >
              {showImages ? 'Hide' : 'Show'}
            </button>
          </div>

          {showImages && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {images.slice(0, 6).map((image, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
                >
                  <img
                    src={image.src}
                    alt={image.alt || `Image ${index + 1}`}
                    title={image.title}
                    className="h-48 w-full object-cover"
                    loading="lazy"
                  />
                  {image.alt && (
                    <p className="p-2 text-xs text-neutral-600 line-clamp-2">{image.alt}</p>
                  )}
                </div>
              ))}
              {images.length > 6 && (
                <p className="col-span-full text-center text-sm text-neutral-500">
                  +{images.length - 6} more image{images.length - 6 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Text preview */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h3 className="font-semibold text-neutral-900">Text Content</h3>
        <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-700">
            {textContent.slice(0, 2000)}
            {textContent.length > 2000 && '...'}
          </p>
        </div>
        {textContent.length > 2000 && (
          <p className="mt-2 text-xs text-neutral-500">
            Showing first 2000 characters of {textContent.length.toLocaleString()} total
          </p>
        )}
      </div>

      {/* Action button */}
      {onProcessWithAI && (
        <button
          type="button"
          onClick={onProcessWithAI}
          className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
        >
          Process with Chrome AI
        </button>
      )}
    </div>
  )
}
