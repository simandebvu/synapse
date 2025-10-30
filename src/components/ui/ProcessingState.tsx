import { CustomSpinner } from '@/components/ui/CustomSpinner'
import { ProgressBar, type ProgressBarProps } from '@/components/ui/ProgressBar'
import type { OperationProgress } from '@/lib/chrome-ai/types/progress'
import { formatTimeRemaining } from '@/lib/chrome-ai/utils/progressCalculator'

type ProcessingStatus = 'idle' | 'preparing' | 'processing' | 'success' | 'error'

interface ProcessingStateProps {
  status: ProcessingStatus
  title?: string
  description?: string
  progress?: number
  children?: React.ReactNode
  showProgress?: boolean
  progressProps?: Partial<ProgressBarProps>

  /** Detailed operation progress (optional) */
  operationProgress?: OperationProgress | null

  /** Show stage information */
  showStage?: boolean

  /** Show estimated time remaining */
  showTimeRemaining?: boolean
}

const statusConfig: Record<ProcessingStatus, { tone: 'synapse' | 'neutral' | 'success'; headline: string; helper: string }> = {
  idle: {
    tone: 'neutral',
    headline: 'Ready when you are',
    helper: 'Add content to start a new transformation run.',
  },
  preparing: {
    tone: 'synapse',
    headline: 'Preparing Chrome AI',
    helper: 'Warming up on-device models so everything runs locally.',
  },
  processing: {
    tone: 'synapse',
    headline: 'Processing your content',
    helper: 'Chrome is reshaping your text according to the selected formats.',
  },
  success: {
    tone: 'success',
    headline: 'Transformation complete',
    helper: 'Review the formats below and copy or favorite the results.',
  },
  error: {
    tone: 'neutral',
    headline: 'Something went wrong',
    helper: 'Try again in a moment or adjust your input.',
  },
}

export const ProcessingState = ({
  status,
  title,
  description,
  progress,
  children,
  showProgress = false,
  progressProps,
  operationProgress,
  showStage = false,
  showTimeRemaining = false,
}: ProcessingStateProps) => {
  const state = statusConfig[status]
  const showSpinner = status === 'preparing' || status === 'processing'

  // Use operation progress if available
  const effectiveProgress = operationProgress?.percentage ?? progress
  const effectiveDescription = operationProgress?.message ?? description ?? state.helper

  // Get stage label for display
  const getStageLabel = (stage: OperationProgress['stage']): string => {
    switch (stage) {
      case 'initializing':
        return 'Initializing'
      case 'processing':
        return 'Processing'
      case 'streaming':
        return 'Streaming'
      case 'finalizing':
        return 'Finalizing'
      case 'complete':
        return 'Complete'
      default:
        return ''
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-neutral-200 bg-white/80 p-6 text-center shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/60">
      {showSpinner && <CustomSpinner tone={state.tone} className="animate-fade-in" />}

      <div className="space-y-1">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {title || state.headline}
        </h3>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          {effectiveDescription}
        </p>

        {/* Show stage if requested and available */}
        {showStage && operationProgress?.stage && (
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-pulse" />
            {getStageLabel(operationProgress.stage)}
          </div>
        )}

        {/* Show time remaining if requested and available */}
        {showTimeRemaining &&
          operationProgress?.estimatedTimeRemaining !== undefined &&
          operationProgress.estimatedTimeRemaining > 0 && (
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {formatTimeRemaining(operationProgress.estimatedTimeRemaining)}
            </p>
          )}
      </div>

      {children}

      {/* Show progress bar if enabled and progress is available */}
      {showProgress && typeof effectiveProgress === 'number' && (
        <ProgressBar
          value={effectiveProgress}
          variant={state.tone === 'success' ? 'success' : 'primary'}
          animated
          showLabel
          {...progressProps}
        />
      )}

      {/* Show detailed metadata if available */}
      {operationProgress?.metadata && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          {typeof operationProgress.metadata.inputLength === 'number' && (
            <span>Input: {operationProgress.metadata.inputLength} chars</span>
          )}
          {typeof operationProgress.metadata.outputLength === 'number' && (
            <span>Output: {operationProgress.metadata.outputLength} chars</span>
          )}
          {typeof operationProgress.metadata.chunks === 'number' && (
            <span>Chunks: {operationProgress.metadata.chunks}</span>
          )}
        </div>
      )}
    </div>
  )
}
