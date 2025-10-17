/**
 * Layout and breakpoint constants
 */

// Tailwind breakpoint values (in pixels)
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const

// Comparison view specific constants
export const COMPARISON_PANEL_MAX_HEIGHT = 600

// Mobile breakpoint for scroll sync (Tailwind 'lg')
export const MOBILE_BREAKPOINT = BREAKPOINTS.lg
