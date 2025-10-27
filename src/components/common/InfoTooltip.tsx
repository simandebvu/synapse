interface InfoTooltipProps {
  content: string
  label?: string
  placement?: 'top' | 'bottom'
}

export const InfoTooltip = ({ content, label = 'More info', placement = 'top' }: InfoTooltipProps) => {
  const positionClasses = placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'

  return (
    <span className="group relative inline-flex items-center justify-center">
      <button
        type="button"
        className="flex h-5 w-5 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-500 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 group-hover:border-primary-300 group-hover:text-primary-600 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 dark:focus-visible:ring-primary-300 dark:group-hover:border-neutral-500 dark:group-hover:text-primary-200"
        aria-label={label}
      >
        <svg
          className="h-3 w-3"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 100 2 1 1 0 000-2zm-1 4a1 1 0 112 0v3a1 1 0 11-2 0v-3z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-20 hidden w-max -translate-x-1/2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 shadow-lg opacity-0 transition-all duration-200 group-hover:block group-hover:opacity-100 group-focus-within:block group-focus-within:opacity-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 ${positionClasses}`}
      >
        {content}
      </span>
    </span>
  )
}
