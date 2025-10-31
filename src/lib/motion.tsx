/* eslint-disable react-refresh/only-export-components */
import {
  createElement,
  forwardRef,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import type { JSX } from 'react'

type TransitionConfig = {
  duration?: number
  delay?: number
  ease?: string
}

type VariantStyles = CSSProperties
type Variants = Record<string, VariantStyles>

type BaseElementProps<T extends HTMLElement> = T extends HTMLButtonElement
  ? ButtonHTMLAttributes<T>
  : HTMLAttributes<T>

type MotionProps<T extends HTMLElement> = BaseElementProps<T> & {
  initial?: VariantStyles | string
  animate?: VariantStyles | string
  whileHover?: VariantStyles
  transition?: TransitionConfig
  variants?: Variants
  style?: CSSProperties
}

const resolveVariant = (
  value: VariantStyles | string | undefined,
  variants?: Variants,
): VariantStyles | undefined => {
  if (!value) return undefined
  if (typeof value === 'string') {
    return variants?.[value]
  }
  return value
}

const createMotionComponent = <T extends HTMLElement>(element: keyof JSX.IntrinsicElements) => {
  const MotionComponent = forwardRef<T, MotionProps<T>>(
    (
      { initial, animate, whileHover, transition, variants, style, onMouseEnter, onMouseLeave, ...rest },
      ref,
    ) => {
      const resolvedInitial = useMemo(
        () => resolveVariant(initial, variants),
        [initial, variants],
      )
      const resolvedAnimate = useMemo(
        () => resolveVariant(animate, variants),
        [animate, variants],
      )
      const baseMotionStyle = resolvedInitial ?? resolvedAnimate

      const [currentStyle, setCurrentStyle] = useState<CSSProperties>(() => ({
        ...(style ?? {}),
        ...(baseMotionStyle ?? {}),
      }))

      useEffect(() => {
        if (!resolvedAnimate) return
        const raf = requestAnimationFrame(() => {
          setCurrentStyle((prev) => ({
            ...prev,
            ...resolvedAnimate,
          }))
        })
        return () => cancelAnimationFrame(raf)
      }, [resolvedAnimate])

      useEffect(() => {
        if (!resolvedInitial) return
        setCurrentStyle((prev) => ({
          ...prev,
          ...resolvedInitial,
        }))
      }, [resolvedInitial])

      useEffect(() => {
        if (!style) return
        setCurrentStyle((prev) => ({
          ...prev,
          ...style,
        }))
      }, [style])

      const transitionStyle = useMemo(() => {
        const duration = transition?.duration ?? 0.35
        const delay = transition?.delay ?? 0
        const ease = transition?.ease ?? 'cubic-bezier(0.16, 1, 0.3, 1)'
        return {
          transition: `all ${duration}s ${ease} ${delay}s`,
        } as CSSProperties
      }, [transition?.duration, transition?.delay, transition?.ease])

      const handleMouseEnter = (event: ReactMouseEvent<T>) => {
        if (onMouseEnter) {
          onMouseEnter(event as never)
        }
        if (whileHover) {
          setCurrentStyle((prev) => ({
            ...prev,
            ...whileHover,
          }))
        }
      }

      const handleMouseLeave = (event: ReactMouseEvent<T>) => {
        if (onMouseLeave) {
          onMouseLeave(event as never)
        }
        if (whileHover && resolvedAnimate) {
          setCurrentStyle((prev) => ({
            ...prev,
            ...resolvedAnimate,
          }))
        }
      }

      return createElement(element, {
        ...rest,
        ref,
        style: { ...transitionStyle, ...currentStyle },
        onMouseEnter: handleMouseEnter,
        onMouseLeave: handleMouseLeave,
      })
    },
  )

  MotionComponent.displayName = `Motion.${String(element)}`
  return MotionComponent
}

export const motion = {
  div: createMotionComponent<HTMLDivElement>('div'),
  section: createMotionComponent<HTMLElement>('section'),
  article: createMotionComponent<HTMLElement>('article'),
  ul: createMotionComponent<HTMLUListElement>('ul'),
  li: createMotionComponent<HTMLLIElement>('li'),
  button: createMotionComponent<HTMLButtonElement>('button'),
  span: createMotionComponent<HTMLSpanElement>('span'),
  header: createMotionComponent<HTMLElement>('header'),
  footer: createMotionComponent<HTMLElement>('footer'),
}

export const AnimatePresence = ({ children }: { children: ReactNode }) => <>{children}</>

export type { Variants }

export default motion
