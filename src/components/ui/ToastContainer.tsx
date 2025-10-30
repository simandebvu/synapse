/**
 * ToastContainer Component
 *
 * Container for rendering toast notifications.
 * Positioned at the top-right of the viewport with proper z-index and spacing.
 *
 * Features:
 * - Fixed positioning at top-right
 * - Stacked toast layout
 * - Responsive positioning
 * - Proper z-index layering
 * - Pointer events management (pass-through except on toasts)
 */

import { Toast } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'

export const ToastContainer = () => {
  const { toasts } = useToast()

  if (toasts.length === 0) {
    return null
  }

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed right-0 top-0 z-50 flex flex-col gap-3 p-4 sm:p-6"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
