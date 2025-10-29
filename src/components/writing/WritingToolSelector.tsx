import type { WritingTool } from '@/lib/chrome-ai/types'
import { InlineHelp } from '@/components/common/InlineHelp'
import { getWritingToolsList } from '@/constants/writingTools'

interface WritingToolSelectorProps {
  selectedTool: WritingTool | null
  onSelectTool: (tool: WritingTool) => void
  disabled?: boolean
  className?: string
}

/**
 * Icon components for each writing tool
 */
const ToolIcons = {
  'check-circle': () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  palette: () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
      />
    </svg>
  ),
  compress: () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5l7 7-7 7"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z"
      />
    </svg>
  ),
  expand: () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
      />
    </svg>
  ),
  list: () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 6h16M4 12h16M4 18h16"
      />
    </svg>
  ),
  lightbulb: () => (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
      />
    </svg>
  ),
}

/**
 * WritingToolSelector - Grid-based tool selection component
 * Displays all available writing tools as cards with icons, labels, and descriptions
 */
export const WritingToolSelector = ({
  selectedTool,
  onSelectTool,
  disabled = false,
  className = '',
}: WritingToolSelectorProps) => {
  const tools = getWritingToolsList()

  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
          Select Writing Tool
        </h3>
        <InlineHelp label="What do the writing tools do?" align="left">
          Pick a specialized helper: Proofread fixes mechanics, Tone Adjust rewrites voice,
          Summarize condenses, Expand elaborates, Key Points extracts highlights, and Suggestions
          offers actionable edits.
        </InlineHelp>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((tool) => {
          const isSelected = selectedTool === tool.tool
          const IconComponent = ToolIcons[tool.icon as keyof typeof ToolIcons] || ToolIcons['check-circle']

          return (
            <button
              key={tool.tool}
              type="button"
              onClick={() => !disabled && onSelectTool(tool.tool)}
              disabled={disabled}
              className={`group relative flex flex-col items-start gap-2 rounded-lg border-2 p-4 text-left transition-all duration-200 ${
                isSelected
                  ? 'border-primary-500 bg-primary-50 shadow-md'
                  : 'border-neutral-200 bg-white hover:border-primary-300 hover:shadow-sm'
              } ${
                disabled
                  ? 'cursor-not-allowed opacity-50'
                  : 'cursor-pointer'
              } focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2`}
              aria-pressed={isSelected}
            >
              {/* Icon and selected indicator */}
              <div className="flex w-full items-center justify-between">
                <div
                  className={`rounded-lg p-2 transition-colors ${
                    isSelected
                      ? 'bg-primary-100 text-primary-600'
                      : 'bg-neutral-100 text-neutral-600 group-hover:bg-primary-50 group-hover:text-primary-500'
                  }`}
                >
                  <IconComponent />
                </div>
                {isSelected && (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-500">
                    <svg
                      className="h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* Label */}
              <div className="flex-1">
                <h4
                  className={`text-base font-semibold ${
                    isSelected ? 'text-primary-900' : 'text-neutral-900'
                  }`}
                >
                  {tool.label}
                </h4>
                <p
                  className={`mt-1 text-sm ${
                    isSelected ? 'text-primary-700' : 'text-neutral-600'
                  }`}
                >
                  {tool.description}
                </p>
              </div>

              {/* Estimated time */}
              {tool.estimatedTime && (
                <div
                  className={`text-xs ${
                    isSelected ? 'text-primary-600' : 'text-neutral-500'
                  }`}
                >
                  ~{tool.estimatedTime}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
