import { useRef, useEffect, useCallback } from 'react'
import { MOBILE_BREAKPOINT } from '@/constants/layout'

export interface UseScrollSyncOptions {
  /**
   * Enable or disable scroll synchronization
   * @default true
   */
  enabled?: boolean

  /**
   * Disable sync on mobile/small screens
   * @default true
   */
  disableOnMobile?: boolean
}

/**
 * Custom hook to synchronize scrolling between two elements
 * Handles proportional scrolling for elements with different heights
 */
export const useScrollSync = (options: UseScrollSyncOptions = {}) => {
  const { enabled = true, disableOnMobile = true } = options

  const leftRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)
  const isEnabledRef = useRef(true)

  // Check if we're on mobile
  const isMobile = useCallback(() => {
    if (!disableOnMobile) return false
    return window.innerWidth < MOBILE_BREAKPOINT
  }, [disableOnMobile])

  // Update enabled state based on options and screen size
  useEffect(() => {
    const updateEnabled = () => {
      isEnabledRef.current = enabled && !isMobile()
    }

    updateEnabled()
    window.addEventListener('resize', updateEnabled)
    return () => window.removeEventListener('resize', updateEnabled)
  }, [enabled, isMobile])

  // Sync scroll from source to target
  const syncScroll = useCallback(
    (source: HTMLDivElement, target: HTMLDivElement) => {
      if (!isEnabledRef.current || isSyncingRef.current) return

      isSyncingRef.current = true

      // Calculate scroll percentage
      const sourceScrollHeight = source.scrollHeight - source.clientHeight
      const sourceScrollTop = source.scrollTop
      const scrollPercentage =
        sourceScrollHeight > 0 ? sourceScrollTop / sourceScrollHeight : 0

      // Apply to target
      const targetScrollHeight = target.scrollHeight - target.clientHeight
      const targetScrollTop = scrollPercentage * targetScrollHeight

      // Use requestAnimationFrame for smooth scrolling
      requestAnimationFrame(() => {
        target.scrollTop = targetScrollTop
        isSyncingRef.current = false
      })
    },
    []
  )

  // Set up scroll listeners
  useEffect(() => {
    const leftEl = leftRef.current
    const rightEl = rightRef.current

    if (!leftEl || !rightEl || !isEnabledRef.current) return

    const handleLeftScroll = () => {
      syncScroll(leftEl, rightEl)
    }

    const handleRightScroll = () => {
      syncScroll(rightEl, leftEl)
    }

    leftEl.addEventListener('scroll', handleLeftScroll, { passive: true })
    rightEl.addEventListener('scroll', handleRightScroll, { passive: true })

    return () => {
      leftEl.removeEventListener('scroll', handleLeftScroll)
      rightEl.removeEventListener('scroll', handleRightScroll)
    }
  }, [syncScroll])

  return { leftRef, rightRef }
}
