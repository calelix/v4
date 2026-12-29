import {
  type FocusEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
} from "react"

import {
  preloadPhoto,
} from "../preload-photo"

const hoverDelayMs = 125
const touchDelayMs = 40
const touchMovementThresholdPx = 8

export function usePhotoIntent(src: string) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touch = useRef<
    | {
        id: number
        x: number
        y: number
        frame: number
      }
    | undefined
  >(undefined)
  const preloaded = useRef<
    | {
        src: string
        image: HTMLImageElement
      }
    | undefined
  >(undefined)

  const cancelPending = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = undefined

    if (touch.current) {
      cancelAnimationFrame(touch.current.frame)
    }
    touch.current = undefined
  }, [])

  const release = useCallback(() => {
    cancelPending()
    preloaded.current = undefined
  }, [cancelPending])

  useEffect(() => release, [release, src])

  const preload = () => {
    if (preloaded.current?.src === src) {
      return
    }

    const image = preloadPhoto(src)

    if (!image) {
      return
    }

    image.onerror = () => {
      if (preloaded.current?.image === image) {
        preloaded.current = undefined
      }
    }
    preloaded.current = {
      src,
      image,
    }
  }

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const isDirectPointer = event.pointerType === "touch" || event.pointerType === "pen"

    if (event.isPrimary && isDirectPointer) {
      cancelPending()
      const started = performance.now()
      const checkDwell = (now: number) => {
        const pending = touch.current

        if (!pending) {
          return
        }

        if (now - started < touchDelayMs) {
          pending.frame = requestAnimationFrame(checkDwell)

          return
        }

        touch.current = undefined
        preload()
      }
      touch.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        // Chromium can defer timers until the active touch ends.
        frame: requestAnimationFrame(checkDwell),
      }
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const start = touch.current

    if (start?.id === event.pointerId) {
      const distance = Math.max(Math.abs(event.clientX - start.x), Math.abs(event.clientY - start.y))

      if (distance > touchMovementThresholdPx) {
        cancelPending()
      }
    }
  }

  const finishTouch = (event: PointerEvent<HTMLButtonElement>) => {
    if (touch.current?.id === event.pointerId) {
      cancelPending()
    }
  }

  const onPointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") {
      cancelPending()
      timer.current = setTimeout(() => {
        timer.current = undefined
        preload()
      }, hoverDelayMs)
    }
  }

  const onFocus = (event: FocusEvent<HTMLButtonElement>) => {
    if (event.currentTarget.matches(":focus-visible")) {
      preload()
    }
  }

  return {
    preload,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishTouch,
      onPointerCancel: finishTouch,
      onPointerLeave: release,
    },
    onPointerEnter,
    onBlur: release,
    onFocus,
  }
}
