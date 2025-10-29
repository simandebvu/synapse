import { useId, useRef, useState } from 'react'
import { InlineHelp } from '@/components/common/InlineHelp'
import {
  getAcceptedFileTypes,
  getSupportedFormatsDisplay,
  formatFileSize,
  MAX_FILE_SIZE,
} from '@/lib/utils/fileValidation'

interface FileUploadDropzoneProps {
  onFilesSelected: (files: FileList) => void
  disabled?: boolean
  multiple?: boolean
}

export const FileUploadDropzone = ({
  onFilesSelected,
  disabled = false,
  multiple = true,
}: FileUploadDropzoneProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const descriptionId = useId()

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (disabled) return

    const { files } = e.dataTransfer
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = e.target
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
    // Reset input value to allow selecting the same file again
    e.target.value = ''
  }

  const handleBrowseClick = () => {
    fileInputRef.current?.click()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault()
      handleBrowseClick()
    }
  }

  return (
    <div
      className={`relative rounded-xl border-2 border-dashed transition ${
        isDragging
          ? 'border-primary-500 bg-primary-50'
          : 'border-neutral-300 bg-neutral-50'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 focus-visible:ring-4 focus-visible:ring-primary-500/40'
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleBrowseClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload files"
      aria-describedby={descriptionId}
      aria-disabled={disabled}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={getAcceptedFileTypes()}
        multiple={multiple}
        onChange={handleFileInputChange}
        disabled={disabled}
        className="hidden"
        aria-hidden="true"
      />

      <div className="px-6 py-8 text-center">
        {/* Upload icon */}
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
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>

        {/* Main text */}
        <div className="mb-2 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <p className="text-base font-semibold text-neutral-900">
              {isDragging ? 'Drop files here' : 'Drop files or click to browse'}
            </p>
            <InlineHelp label="How does file upload work?">
              Files never leave your browser. Synapse validates each file, enforces the 10 MB limit,
              and extracts text locally before populating the workspace.
            </InlineHelp>
          </div>
          <p className="text-sm text-neutral-600">
            {multiple ? 'Upload one or more files' : 'Upload a single file'}
          </p>
        </div>

        {/* Supported formats */}
        <div id={descriptionId} className="mt-4 space-y-1 text-xs text-neutral-500">
          <p>
            <span className="font-medium">Supported formats:</span>{' '}
            {getSupportedFormatsDisplay()}
          </p>
          <p>
            <span className="font-medium">Maximum size:</span>{' '}
            {formatFileSize(MAX_FILE_SIZE)} per file
          </p>
        </div>

        {/* Browse button - visible for accessibility */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            handleBrowseClick()
          }}
          disabled={disabled}
          className="mt-6 rounded-xl border border-primary-600 bg-white px-4 py-2 text-sm font-semibold text-primary-600 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Browse files
        </button>
      </div>
    </div>
  )
}
