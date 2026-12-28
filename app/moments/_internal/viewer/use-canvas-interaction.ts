import {
  type MouseEvent,
  type PointerEvent,
  useRef,
} from "react"

const clickMovementThresholdPx = 10
const horizontalSwipeThresholdPx = 48

interface CanvasInteraction {
  onPrevious?: () => void
  onNext?: () => void
  onClose: () => void
}

export function useCanvasInteraction({
  onPrevious,
  onNext,
  onClose,
}: CanvasInteraction) {
  const touchStart = useRef<{
    id: number
    x: number
    y: number
  } | null>(null)
  const shouldSuppressClick = useRef(false)

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    shouldSuppressClick.current = false
    const isPrimaryTouch = event.pointerType === "touch" && event.isPrimary

    if (isPrimaryTouch) {
      touchStart.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      }
    }
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = touchStart.current

    if (start?.id !== event.pointerId) {
      return
    }

    touchStart.current = null
    const horizontalOffset = event.clientX - start.x
    const horizontalDistance = Math.abs(horizontalOffset)
    const verticalDistance = Math.abs(event.clientY - start.y)
    shouldSuppressClick.current = Math.max(horizontalDistance, verticalDistance) > clickMovementThresholdPx

    const isHorizontalSwipe = horizontalDistance > Math.max(horizontalSwipeThresholdPx, verticalDistance)

    if (isHorizontalSwipe) {
      const navigate = horizontalOffset > 0 ? onPrevious : onNext
      navigate?.()
    }
  }

  const handlePointerCancel = () => {
    touchStart.current = null
  }

  const handleImageAreaClick = (event: MouseEvent<HTMLDivElement>) => {
    if (shouldSuppressClick.current) {
      return
    }

    const target = event.target
    const isLoadedImage = target instanceof HTMLImageElement && target.naturalWidth > 0

    if (isLoadedImage && isInsideContainedImage(target, event.clientX, event.clientY)) {
      return
    }

    const isImageFallback = target instanceof HTMLElement && target.getAttribute("role") === "img"

    if (!isImageFallback) {
      onClose()
    }
  }

  return {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onClick: handleImageAreaClick,
  }
}

function isInsideContainedImage(image: HTMLImageElement, x: number, y: number) {
  const {
    left,
    top,
    width,
    height,
  } = image.getBoundingClientRect()
  const {
    naturalWidth,
    naturalHeight,
  } = image
  const scale = Math.min(width / naturalWidth, height / naturalHeight)
  const imageHalfWidth = (naturalWidth * scale) / 2
  const imageHalfHeight = (naturalHeight * scale) / 2
  const offsetX = Math.abs(x - left - width / 2)
  const offsetY = Math.abs(y - top - height / 2)

  return offsetX <= imageHalfWidth && offsetY <= imageHalfHeight
}
