import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import type {
  Photo,
} from "../photos"
import {
  createPixelVariables,
} from "../pixel-variables"

import {
  type PreviewPosition,
  locatePreview,
  previewDrift,
} from "./preview-position"

interface PreviewSession {
  owner: HTMLButtonElement
  dismissal: AbortController
  timer?: number
}

interface ActivePreview {
  revision: number
  photos: Photo[]
  position: PreviewPosition
}

export function usePreviewSession() {
  const [preview, setPreview] = useState<ActivePreview | null>(null)
  const previewVariables = useRef<ReturnType<typeof createPixelVariables> | null>(null)
  const position = preview?.position
  const attachPreview = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element || !position) {
        return
      }

      const variables = createPixelVariables(element)
      variables.set("--moments-preview-top", position.top)
      variables.set("--moments-preview-left", position.left)
      variables.set("--moments-preview-width", position.width)
      variables.set("--moments-preview-height", position.height)
      previewVariables.current = variables

      return () => {
        variables.dispose()
        if (previewVariables.current === variables) {
          previewVariables.current = null
        }
      }
    },
    [position]
  )
  const [session] = useState(() => {
    let active: PreviewSession | null = null
    let revision = 0

    const dismiss = (owner?: HTMLButtonElement) => {
      if (!active || (owner && owner !== active.owner)) {
        return false
      }

      window.clearTimeout(active.timer)
      active.dismissal.abort()
      active = null

      return true
    }

    const hide = (owner?: HTMLButtonElement) => {
      if (dismiss(owner)) {
        setPreview(null)
      }
    }

    const show = (photos: Photo[], owner: HTMLButtonElement, delay: number, onReveal: () => void) => {
      hide()

      const dismissal = new AbortController()
      const next: PreviewSession = {
        owner,
        dismissal,
      }
      active = next
      listenForDismissal(() => hide(owner), dismissal.signal)

      const reveal = () => {
        next.timer = undefined
        const position = owner.isConnected ? locatePreview(owner) : null

        if (position) {
          onReveal()
          setPreview({
            revision: ++revision,
            photos,
            position,
          })
        } else {
          hide(owner)
        }
      }

      if (delay > 0) {
        next.timer = window.setTimeout(reveal, delay)
      } else {
        reveal()
      }
    }

    const follow = (owner: HTMLButtonElement, x: number, y: number) => {
      const variables = previewVariables.current

      if (owner === active?.owner && variables) {
        const drift = previewDrift(owner, x, y)
        variables.set("--moments-preview-drift-x", drift.x)
        variables.set("--moments-preview-drift-y", drift.y)
      }
    }

    return {
      show,
      hide,
      follow,
      stop: () => {
        dismiss()
      },
    }
  })

  useEffect(() => session.stop, [session])

  return {
    preview,
    attachPreview,
    session,
  }
}

function listenForDismissal(dismiss: () => void, signal: AbortSignal) {
  window.addEventListener("resize", dismiss, {
    signal,
  })
  window.addEventListener("scroll", dismiss, {
    signal,
    capture: true,
  })
  document.addEventListener("pointerdown", dismiss, {
    signal,
  })
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        dismiss()
      }
    },
    {
      signal,
    }
  )
}
