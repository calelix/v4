import {
  useCallback,
  useRef,
} from "react"

export function jumpToTop() {
  window.scrollTo({
    top: 0,
    behavior: "instant",
  })
}

export function useScrollToTop() {
  const pendingScrollEnd = useRef<(() => void) | null>(null)
  const cancelScrollToTop = useCallback(() => {
    if (pendingScrollEnd.current) {
      window.removeEventListener("scrollend", pendingScrollEnd.current)
      pendingScrollEnd.current = null
    }
  }, [])

  const scrollToTop = (onTop?: () => void) => {
    cancelScrollToTop()

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const supportsScrollEnd = "onscrollend" in window
    const shouldScrollImmediately =
      prefersReducedMotion ||
      !supportsScrollEnd ||
      window.scrollY === 0

    if (shouldScrollImmediately) {
      jumpToTop()
      onTop?.()

      return
    }

    if (onTop) {
      const finish = () => {
        pendingScrollEnd.current = null

        if (window.scrollY < 1) {
          onTop()
        }
      }

      pendingScrollEnd.current = finish
      window.addEventListener("scrollend", finish, {
        once: true,
      })
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    })
  }

  return {
    scrollToTop,
    cancelScrollToTop,
  }
}
