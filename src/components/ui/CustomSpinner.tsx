import type { HTMLAttributes } from 'react'

interface CustomSpinnerProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg'
  tone?: 'synapse' | 'neutral' | 'success'
}

const sizeMap = {
  sm: 'h-6 w-6 border-2',
  md: 'h-10 w-10 border-[3px]',
  lg: 'h-14 w-14 border-4',
}

const toneMap = {
  synapse: {
    base: 'border-synapse-200',
    highlight: 'border-t-synapse-500',
  },
  neutral: {
    base: 'border-neutral-200',
    highlight: 'border-t-neutral-500',
  },
  success: {
    base: 'border-accessibility-success/20',
    highlight: 'border-t-accessibility-success',
  },
}

export const CustomSpinner = ({ size = 'md', tone = 'synapse', className = '', ...props }: CustomSpinnerProps) => {
  const sizeClasses = sizeMap[size]
  const toneClasses = toneMap[tone]

  return (
    <div
      role="status"
      className={`relative inline-flex items-center justify-center ${className}`}
      {...props}
    >
      <span className="sr-only">Loading</span>
      <div
        className={`animate-spin rounded-full border-solid ${sizeClasses} ${toneClasses.base} ${toneClasses.highlight}`}
      />
      <div className="absolute inset-0 animate-pulse-slow rounded-full bg-synapse-500/10 blur-xl" aria-hidden />
    </div>
  )
}
