import {
  useCallback,
} from "react"

import {
  RequestStatus,
} from "../request-status"
import type {
  MomentView,
  RequestState,
} from "../photos"

import {
  feedErrorMessage,
} from "./feed-error-message"

interface PageBoundaryProps {
  enabled: boolean
  paused?: boolean
  status?: RequestState
  view: MomentView
  onLoad: () => void
}

export function PageBoundary({
  enabled,
  paused,
  status,
  view,
  onLoad,
}: PageBoundaryProps) {
  const canObserve = !paused && !status
  const observeBoundary = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) {
        return
      }

      let active = true
      const observer = new IntersectionObserver(
        ([entry]) => {
          const shouldLoad = active && entry.isIntersecting

          if (shouldLoad) {
            onLoad()
          }
        },
        {
          rootMargin: "240px 0px",
        }
      )
      observer.observe(node)

      return () => {
        active = false
        observer.disconnect()
      }
    },
    [onLoad]
  )

  if (!enabled) {
    return null
  }

  return (
    <div
      ref={canObserve ? observeBoundary : undefined}
      className="grid min-h-11 place-items-center text-sm text-muted-foreground"
    >
      <RequestStatus status={status} errorMessage={feedErrorMessage(view)} onRetry={onLoad} />
    </div>
  )
}
