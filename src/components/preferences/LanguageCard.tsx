import type { ReactElement } from 'react'

interface LanguageCardProps {
  code: string
  name: string
  isFavorite: boolean
  onToggleFavorite: (code: string) => void
}

export const LanguageCard = ({
  code,
  name,
  isFavorite,
  onToggleFavorite,
}: LanguageCardProps): ReactElement => {
  return (
    <button
      key={code}
      type="button"
      onClick={() => onToggleFavorite(code)}
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition hc-surface ${
        isFavorite
          ? 'border-yellow-300 bg-yellow-50 hc-surface--active'
          : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50'
      }`}
    >
      <svg
        className={`h-5 w-5 flex-shrink-0 ${
          isFavorite
            ? 'fill-yellow-500 text-yellow-500 hc-icon-accent'
            : 'text-neutral-300'
        }`}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill={isFavorite ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={isFavorite ? 0 : 1.5}
      >
        <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.368c.499.033.702.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385c.114.478-.398.86-.81.61l-4.813-2.946a.563.563 0 00-.586 0l-4.813 2.946c-.412.25-.924-.132-.81-.61l1.285-5.385a.563.563 0 00-.182-.557l-4.204-3.602c-.38-.325-.178-.955.321-.988l5.518-.368a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
      <div className="flex-1">
        <span
          className={`text-sm font-medium ${
            isFavorite ? 'text-yellow-900 hc-text-accent' : 'text-neutral-700'
          }`}
        >
          {name}
        </span>
        <span className="ml-2 text-xs text-neutral-500">{code}</span>
      </div>
    </button>
  )
}
