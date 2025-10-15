import { useEffect, useState } from 'react'
import { DetailedProgressBar } from '@/components/ui/ProgressBar'
import type { ExtractionProgress } from '@/lib/utils/fileProcessor'
import { isApproachingTimeout } from '@/lib/utils/fileProcessor'

interface FileExtractionProgressProps {
  fileName: string
  progress: ExtractionProgress
  startTime?: number
  showElapsedTime?: boolean
  fileSize?: number
}

export const FileExtractionProgress = ({
  fileName,
  progress,
  startTime,
  showElapsedTime = true,
  fileSize = 0,
}: FileExtractionProgressProps) => {
  const [elapsedTime, setElapsedTime] = useState(0)

  // Update elapsed time
  useEffect(() => {
    if (!startTime || progress.stage === 'complete' || progress.stage === 'error') {
      return
    }

    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTime)
    }, 100)

    return () => clearInterval(interval)
  }, [startTime, progress.stage])

  const formatElapsedTime = (ms: number): string => {
    return `${(ms / 1000).toFixed(1)}s`
  }

  const getStageDisplayName = (stage: ExtractionProgress['stage']): string => {
    switch (stage) {
      case 'reading':
        return 'Reading file'
      case 'parsing':
        return 'Parsing document'
      case 'extracting':
        return 'Extracting text'
      case 'complete':
        return 'Complete'
      case 'error':
        return 'Error'
      default:
        return 'Processing'
    }
  }

  const showTimeoutWarning = startTime && isApproachingTimeout(elapsedTime, fileSize)

  return (
    <div className="space-y-2">
      {/* File name and stage */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="truncate text-sm font-medium text-neutral-900">{fileName}</p>
          <p className="mt-0.5 text-xs text-neutral-600">
            {getStageDisplayName(progress.stage)}
          </p>
        </div>

        {/* Elapsed time */}
        {showElapsedTime && startTime && (
          <div
            className={`flex-shrink-0 text-xs font-medium ${
              showTimeoutWarning ? 'text-orange-600' : 'text-neutral-600'
            }`}
          >
            {formatElapsedTime(elapsedTime)}
            {showTimeoutWarning && (
              <span className="ml-1" aria-label="Warning">
                ⚠️
              </span>
            )}
          </div>
        )}
      </div>

      {/* Progress bar */}
      {progress.stage !== 'error' && (
        <DetailedProgressBar
          value={progress.progress}
          max={100}
          variant={showTimeoutWarning ? 'warning' : 'primary'}
          size="sm"
          animated={progress.stage !== 'complete'}
        />
      )}

      {/* Progress message */}
      {progress.message && (
        <p
          className={`text-xs ${
            progress.stage === 'error'
              ? 'text-red-600'
              : progress.stage === 'complete'
                ? 'text-green-600'
                : 'text-neutral-600'
          }`}
        >
          {progress.message}
        </p>
      )}

      {/* Timeout warning message */}
      {showTimeoutWarning && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2">
          <p className="text-xs text-orange-800">
            <span className="font-semibold">Taking longer than expected.</span> Large
            files may take up to 5 seconds to process.
          </p>
        </div>
      )}
    </div>
  )
}
