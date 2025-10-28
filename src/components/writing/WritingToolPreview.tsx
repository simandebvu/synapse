import { ComparisonView } from '@/components/content/ComparisonView'

interface WritingToolPreviewProps {
  originalText: string
  processedText: string
  toolLabel: string
  className?: string
}

/**
 * WritingToolPreview - Display before/after comparison for writing tool results
 * Wraps the ComparisonView component with writing-tools-specific labels and controls
 */
export const WritingToolPreview = ({
  originalText,
  processedText,
  toolLabel,
  className = '',
}: WritingToolPreviewProps) => {
  return (
    <div className={className}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
          {toolLabel} Result
        </h3>
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <span className="font-medium text-neutral-800">Compare versions</span>
          <span className="text-neutral-500">Original vs {toolLabel.toLowerCase()}</span>
        </div>
      </div>

      <ComparisonView originalText={originalText} simplifiedText={processedText} />
    </div>
  )
}
