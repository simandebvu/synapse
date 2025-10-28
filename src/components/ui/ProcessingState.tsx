import { CustomSpinner } from '@/components/ui/CustomSpinner'
import { ProgressBar, type ProgressBarProps } from '@/components/ui/ProgressBar'

type ProcessingStatus = 'idle' | 'preparing' | 'processing' | 'success' | 'error'

interface ProcessingStateProps {
  status: ProcessingStatus
  title?: string
  description?: string
  progress?: number
  children?: React.ReactNode
  showProgress?: boolean
  progressProps?: Partial<ProgressBarProps>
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
}: ProcessingStateProps) => {
  const state = statusConfig[status]
  const showSpinner = status === 'preparing' || status === 'processing'

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-neutral-200 bg-white/80 p-6 text-center shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/60">
      {showSpinner && <CustomSpinner tone={state.tone} className="animate-fade-in" />}
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {title || state.headline}
        </h3>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          {description || state.helper}
        </p>
      </div>

      {children}

      {showProgress && typeof progress === 'number' && (
        <ProgressBar
          value={progress}
          variant={state.tone === 'success' ? 'success' : 'primary'}
          animated
          showLabel
          {...progressProps}
        />
      )}
    </div>
  )
}
