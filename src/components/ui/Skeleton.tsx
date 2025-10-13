/**
 * Skeleton Loader Components
 * Placeholder UI elements for loading states
 */

export interface SkeletonProps {
  /**
   * Width of the skeleton (CSS value)
   * @default '100%'
   */
  width?: string | number

  /**
   * Height of the skeleton (CSS value)
   * @default '1rem'
   */
  height?: string | number

  /**
   * Border radius variant
   * @default 'md'
   */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full'

  /**
   * Additional className
   */
  className?: string

  /**
   * Animation style
   * @default 'pulse'
   */
  animation?: 'pulse' | 'wave' | 'none'
}

const roundedClasses = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
}

const animationClasses = {
  pulse: 'animate-pulse',
  wave: 'animate-shimmer bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]',
  none: '',
}

export const Skeleton = ({
  width = '100%',
  height = '1rem',
  rounded = 'md',
  className = '',
  animation = 'pulse',
}: SkeletonProps) => {
  const widthStyle = typeof width === 'number' ? `${width}px` : width
  const heightStyle = typeof height === 'number' ? `${height}px` : height

  return (
    <div
      className={`bg-neutral-200 ${roundedClasses[rounded]} ${animationClasses[animation]} ${className}`}
      style={{ width: widthStyle, height: heightStyle }}
      role="status"
      aria-label="Loading"
    />
  )
}

/**
 * Skeleton for text lines
 */
export const SkeletonText = ({
  lines = 3,
  lastLineWidth = '80%',
}: {
  lines?: number
  lastLineWidth?: string
}) => {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          height="0.875rem"
          width={i === lines - 1 ? lastLineWidth : '100%'}
        />
      ))}
    </div>
  )
}

/**
 * Skeleton for a card with title and content
 */
export const SkeletonCard = ({ hasImage = false }: { hasImage?: boolean }) => {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      {hasImage && <Skeleton height="12rem" className="mb-4" />}
      <Skeleton height="1.5rem" width="60%" className="mb-3" />
      <SkeletonText lines={3} />
    </div>
  )
}

/**
 * Skeleton for a conversation message
 */
export const SkeletonMessage = ({ isUser = false }: { isUser?: boolean }) => {
  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[80%] rounded-lg p-3 ${
          isUser ? 'bg-primary-100' : 'bg-neutral-100'
        }`}
      >
        <SkeletonText lines={2} lastLineWidth="70%" />
      </div>
    </div>
  )
}

/**
 * Skeleton for a list item
 */
export const SkeletonListItem = () => {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <Skeleton width={40} height={40} rounded="full" />
      <div className="flex-1">
        <Skeleton height="1rem" width="40%" className="mb-2" />
        <Skeleton height="0.75rem" width="60%" />
      </div>
    </div>
  )
}

/**
 * Skeleton for a table
 */
export const SkeletonTable = ({
  rows = 5,
  columns = 4,
}: {
  rows?: number
  columns?: number
}) => {
  return (
    <div className="w-full space-y-2">
      {/* Header */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }, (_, i) => (
          <Skeleton key={i} height="2rem" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div
          key={rowIndex}
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        >
          {Array.from({ length: columns }, (_, colIndex) => (
            <Skeleton key={colIndex} height="1.5rem" />
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Skeleton for a form
 */
export const SkeletonForm = ({ fields = 3 }: { fields?: number }) => {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton height="1rem" width="30%" />
          <Skeleton height="2.5rem" />
        </div>
      ))}
      <Skeleton height="2.5rem" width="8rem" className="mt-6" />
    </div>
  )
}

/**
 * Skeleton for diagnostic panel
 */
export const SkeletonDiagnostics = () => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton height="1.5rem" width="12rem" />
        <Skeleton height="2rem" width="5rem" />
      </div>
      <div className="space-y-2">
        <Skeleton height="1rem" width="8rem" />
        <div className="space-y-1">
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </div>
      </div>
    </div>
  )
}
