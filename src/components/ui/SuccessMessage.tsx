import type { ReactNode } from 'react'

export interface SuccessMetric {
  label: string
  value: string
}

interface SuccessMessageProps {
  icon?: ReactNode
  message: string
  metrics?: SuccessMetric[]
  action?: ReactNode
}

export const SuccessMessage = ({ icon, message, metrics, action }: SuccessMessageProps) => {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-accessibility-success/40 bg-accessibility-success/5 p-5 text-sm text-neutral-700 shadow-soft transition dark:border-accessibility-success/30 dark:bg-accessibility-success/10 dark:text-neutral-200">
      <div className="flex items-start gap-3">
        {icon && <div className="text-accessibility-success">{icon}</div>}
        <div className="space-y-1">
          <p className="text-base font-semibold text-accessibility-success">{message}</p>
          {metrics && metrics.length > 0 && (
            <dl className="grid gap-3 sm:grid-cols-3">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-accessibility-success/20 bg-white/70 px-3 py-2 text-left shadow-sm dark:border-accessibility-success/10 dark:bg-neutral-900/60">
                  <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {metric.label}
                  </dt>
                  <dd className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      {action && <div className="text-right">{action}</div>}
    </div>
  )
}
