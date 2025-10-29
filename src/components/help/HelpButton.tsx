/**
 * HelpButton Component
 *
 * A reusable button for opening the help panel.
 * Can open the help panel to a specific topic or to the general help view.
 *
 * Features:
 * - Multiple variants (icon, text, combo)
 * - Can link to specific help topics
 * - Tooltip on hover
 * - Keyboard accessible
 *
 * Usage:
 * ```tsx
 * // Icon only button
 * <HelpButton variant="icon" onClick={openHelp} />
 *
 * // Text button
 * <HelpButton variant="text" onClick={openHelp}>Get Help</HelpButton>
 *
 * // Button with topic
 * <HelpButton topicId="workspace-overview" onClick={() => openHelpTopic('workspace-overview')} />
 * ```
 */

import type { ReactNode } from 'react'

interface HelpButtonProps {
  variant?: 'icon' | 'text' | 'combo'
  size?: 'small' | 'medium' | 'large'
  topicId?: string
  onClick?: () => void
  children?: ReactNode
  className?: string
  tooltipText?: string
}

// Question mark icon for help
const HelpIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

export const HelpButton = ({
  variant = 'icon',
  size = 'medium',
  topicId: _topicId,
  onClick,
  children,
  className = '',
  tooltipText = 'Open help',
}: HelpButtonProps) => {
  // Size classes
  const sizeClasses = {
    small: 'p-1.5 text-xs',
    medium: 'p-2 text-sm',
    large: 'p-3 text-base',
  }

  // Icon sizes
  const iconSizes = {
    small: 'h-4 w-4',
    medium: 'h-5 w-5',
    large: 'h-6 w-6',
  }

  const buttonContent = () => {
    switch (variant) {
      case 'icon':
        return <HelpIcon className={iconSizes[size]} />

      case 'text':
        return <span>{children || 'Help'}</span>

      case 'combo':
        return (
          <>
            <HelpIcon className={iconSizes[size]} />
            <span>{children || 'Help'}</span>
          </>
        )

      default:
        return <HelpIcon className={iconSizes[size]} />
    }
  }

  return (
    <button
      onClick={onClick}
      title={tooltipText}
      aria-label={tooltipText}
      className={`
        inline-flex items-center gap-2 rounded-lg font-medium
        text-neutral-600 transition-colors
        hover:bg-neutral-100 hover:text-neutral-900
        focus:outline-none focus:ring-2 focus:ring-synapse-primary focus:ring-offset-2
        dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100
        ${variant === 'icon' ? sizeClasses[size] : 'px-3 py-2 text-sm'}
        ${className}
      `}
    >
      {buttonContent()}
    </button>
  )
}
