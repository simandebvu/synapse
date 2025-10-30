/**
 * Toast Notification State Management System
 *
 * Provides a centralized, subscription-based state management for toast notifications.
 * Uses a pub-sub pattern similar to the error reporting system for consistency.
 *
 * Features:
 * - Auto-dismiss with configurable duration
 * - Manual dismiss
 * - Multiple toast types (success, error, warning, info)
 * - Action buttons
 * - Unique ID generation
 * - Maximum toast limit
 */

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number // milliseconds, 0 = no auto-dismiss
  action?: ToastAction
  dismissible?: boolean
  createdAt: number
}

export interface ToastOptions {
  type?: ToastType
  message?: string
  duration?: number
  action?: ToastAction
  dismissible?: boolean
}

type ToastListener = (toasts: Toast[]) => void

// State
const toasts: Toast[] = []
const listeners = new Set<ToastListener>()
const MAX_TOASTS = 5
const DEFAULT_DURATION = 5000 // 5 seconds

// Utility: Generate unique ID
let toastIdCounter = 0
const generateToastId = (): string => {
  return `toast-${Date.now()}-${++toastIdCounter}`
}

// Notify all listeners of state changes
const notifyListeners = () => {
  listeners.forEach((listener) => listener([...toasts]))
}

// Subscribe to toast state changes
export const subscribeToToasts = (listener: ToastListener): (() => void) => {
  listeners.add(listener)

  // Immediately notify with current state
  listener([...toasts])

  // Return unsubscribe function
  return () => {
    listeners.delete(listener)
  }
}

// Add a toast to the state
export const showToast = (title: string, options: ToastOptions = {}): string => {
  const toast: Toast = {
    id: generateToastId(),
    type: options.type || 'info',
    title,
    message: options.message,
    duration: options.duration !== undefined ? options.duration : DEFAULT_DURATION,
    action: options.action,
    dismissible: options.dismissible !== false, // default true
    createdAt: Date.now(),
  }

  // Add to beginning of array (newest first)
  toasts.unshift(toast)

  // Enforce max toasts limit
  if (toasts.length > MAX_TOASTS) {
    toasts.splice(MAX_TOASTS)
  }

  notifyListeners()

  // Auto-dismiss if duration > 0
  if (toast.duration && toast.duration > 0) {
    setTimeout(() => {
      dismissToast(toast.id)
    }, toast.duration)
  }

  return toast.id
}

// Dismiss a specific toast
export const dismissToast = (id: string): void => {
  const index = toasts.findIndex((t) => t.id === id)

  if (index !== -1) {
    toasts.splice(index, 1)
    notifyListeners()
  }
}

// Dismiss all toasts
export const dismissAllToasts = (): void => {
  toasts.length = 0
  notifyListeners()
}

// Convenience methods for different toast types
export const showSuccessToast = (
  title: string,
  options?: Omit<ToastOptions, 'type'>
): string => {
  return showToast(title, { ...options, type: 'success' })
}

export const showErrorToast = (
  title: string,
  options?: Omit<ToastOptions, 'type'>
): string => {
  return showToast(title, { ...options, type: 'error', duration: options?.duration ?? 7000 })
}

export const showWarningToast = (
  title: string,
  options?: Omit<ToastOptions, 'type'>
): string => {
  return showToast(title, { ...options, type: 'warning', duration: options?.duration ?? 6000 })
}

export const showInfoToast = (
  title: string,
  options?: Omit<ToastOptions, 'type'>
): string => {
  return showToast(title, { ...options, type: 'info' })
}

// Get current toasts (for testing/debugging)
export const getToasts = (): Toast[] => {
  return [...toasts]
}
