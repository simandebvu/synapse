import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  tone?: 'default' | 'workspace' | 'history'
}

const toneClasses = {
  default: 'border-neutral-200 bg-white/80 dark:border-neutral-700 dark:bg-neutral-900/60',
  workspace: 'border-synapse-200 bg-synapse-50/70 dark:border-synapse-500/30 dark:bg-neutral-900/50',
  history: 'border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900/50',
}

export const EmptyState = ({ icon, title, description, action, tone = 'default' }: EmptyStateProps) => {
  return (
    <div
      className={`flex flex-col items-center gap-4 rounded-2xl border p-8 text-center shadow-soft transition ${toneClasses[tone]}`}
    >
      {icon && <div className="text-3xl text-synapse-500 dark:text-synapse-300">{icon}</div>}
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
        {description && (
          <p className="text-sm text-neutral-600 dark:text-neutral-300">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}
