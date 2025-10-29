import { useId, useState, type ReactNode } from 'react'

interface InlineHelpProps {
  /** Accessible label announced by screen readers */
  label: string
  /** Tooltip content rendered inside the popover */
  children: ReactNode
  /** Optional alignment tweak when space is limited */
  align?: 'left' | 'right'
}

/**
 * InlineHelp renders a small info button that reveals contextual guidance.
 * It opens on hover, focus, or click and closes when the control loses focus.
 */
export const InlineHelp = ({ label, children, align = 'right' }: InlineHelpProps) => {
  const tooltipId = useId()
  const [open, setOpen] = useState(false)

  const handleToggle = () => {
    setOpen((current) => !current)
  }

  const handleClose = () => {
    setOpen(false)
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          handleToggle()
        }}
        onMouseDown={(event) => {
          event.stopPropagation()
        }}
        onFocus={() => setOpen(true)}
        onBlur={handleClose}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={handleClose}
        className="flex h-5 w-5 items-center justify-center rounded-full border border-primary-200 bg-primary-50 text-primary-600 transition hover:bg-primary-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 dark:border-primary-500/40 dark:bg-primary-500/10 dark:text-primary-100 dark:hover:bg-primary-500/20 dark:focus-visible:ring-primary-500/40"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M18 10A8 8 0 112 10a8 8 0 0116 0zm-8-5a1.25 1.25 0 100 2.5A1.25 1.25 0 0010 5zm-1.5 4.75A1.25 1.25 0 0111.75 9v5a1.25 1.25 0 11-2.5 0v-3.5H8a1.25 1.25 0 010-2.5h.5z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute z-20 mt-2 min-w-[14rem] max-w-xs rounded-lg border border-primary-100 bg-white p-3 text-xs text-neutral-700 shadow-lg transition-opacity duration-150 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 ${
          open ? 'opacity-100' : 'opacity-0'
        } ${align === 'left' ? 'left-0' : 'right-0'}`}
      >
        {children}
      </span>
    </span>
  )
}
