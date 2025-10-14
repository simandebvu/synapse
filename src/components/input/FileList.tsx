import { DetailedProgressBar } from '@/components/ui/ProgressBar'
import { SUPPORTED_FILE_TYPES, formatFileSize } from '@/lib/utils/fileValidation'
import type { UploadedFile } from '@/hooks/useFileUpload'

interface FileListProps {
  files: UploadedFile[]
  onRemoveFile: (fileId: string) => void
  showProgress?: boolean
}

export const FileList = ({
  files,
  onRemoveFile,
  showProgress = true,
}: FileListProps) => {
  if (files.length === 0) {
    return null
  }

  const getFileIcon = (file: UploadedFile): string => {
    if (!file.validation.fileType) return '📄'
    return SUPPORTED_FILE_TYPES[file.validation.fileType]?.icon || '📄'
  }

  const getStatusColor = (status: UploadedFile['status']): string => {
    switch (status) {
      case 'pending':
        return 'text-neutral-600'
      case 'processing':
        return 'text-primary-600'
      case 'complete':
        return 'text-green-600'
      case 'error':
        return 'text-red-600'
      default:
        return 'text-neutral-600'
    }
  }

  const getStatusLabel = (file: UploadedFile): string => {
    switch (file.status) {
      case 'pending':
        return 'Ready to process'
      case 'processing':
        return file.progress?.message || 'Processing...'
      case 'complete':
        return `Extracted in ${file.result?.extractionTime ? (file.result.extractionTime / 1000).toFixed(2) : '0'}s`
      case 'error':
        return file.progress?.message || file.validation.error || 'Error'
      default:
        return 'Unknown status'
    }
  }

  return (
    <div className="space-y-3">
      {files.map((file) => (
        <div
          key={file.id}
          className={`rounded-xl border bg-white p-4 transition ${
            file.status === 'error'
              ? 'border-red-200 bg-red-50'
              : 'border-neutral-200'
          }`}
        >
          {/* File header */}
          <div className="flex items-start gap-3">
            {/* File icon */}
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-2xl"
              aria-hidden="true"
            >
              {getFileIcon(file)}
            </div>

            {/* File info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {file.file.name}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {formatFileSize(file.file.size)}
                  </p>
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => onRemoveFile(file.id)}
                  disabled={file.status === 'processing'}
                  className="flex-shrink-0 rounded-lg p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={`Remove ${file.file.name}`}
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Status */}
              <div className="mt-2">
                <p className={`text-xs font-medium ${getStatusColor(file.status)}`}>
                  {file.status === 'complete' && (
                    <span className="mr-1" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  {file.status === 'error' && (
                    <span className="mr-1" aria-hidden="true">
                      ✕
                    </span>
                  )}
                  {getStatusLabel(file)}
                </p>
              </div>

              {/* Progress bar */}
              {showProgress &&
                file.status === 'processing' &&
                file.progress &&
                file.progress.progress > 0 && (
                  <div className="mt-3">
                    <DetailedProgressBar
                      value={file.progress.progress}
                      max={100}
                      variant="primary"
                      size="sm"
                      animated={true}
                      subtitle={file.progress.message}
                    />
                  </div>
                )}

              {/* Extraction result info */}
              {file.status === 'complete' && file.result?.text && (
                <div className="mt-2 text-xs text-neutral-600">
                  Extracted {file.result.text.length.toLocaleString()} characters
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
