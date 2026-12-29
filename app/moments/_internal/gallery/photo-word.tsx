import {
  type FocusEvent,
  type PointerEvent,
  use,
  useCallback,
} from "react"

import {
  Button,
} from "@/components/ui/button"

import {
  EssayPreviewContext,
} from "../essay-preview"
import type {
  Photo,
} from "../photos"
import type {
  RegisterPhotoButton,
} from "../viewer/use-photo-button-focus"

import {
  usePhotoIntent,
} from "./use-photo-intent"

const hoverPreviewDelayMs = 125

interface PhotoWordProps {
  text: string
  photos: Photo[]
  onOpen: (photo: Photo) => void
  registerPhotoButton: RegisterPhotoButton
}

export function PhotoWord({
  text,
  photos,
  onOpen,
  registerPhotoButton,
}: PhotoWordProps) {
  const previewControls = use(EssayPreviewContext)
  const intent = usePhotoIntent(photos[0].src)
  const attachButton = useCallback(
    (button: HTMLButtonElement | null) => {
      if (!button) {
        return
      }

      const unregister = photos.map((photo) => registerPhotoButton(photo.key, button))

      return () => {
        previewControls?.hide(button)
        for (const remove of unregister) {
          remove()
        }
      }
    },
    [previewControls, photos, registerPhotoButton]
  )

  const handlePointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") {
      previewControls?.show(photos, event.currentTarget, hoverPreviewDelayMs, intent.preload)
    }
  }
  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    intent.pointerHandlers.onPointerMove(event)
    previewControls?.follow(event.currentTarget, event.clientX, event.clientY)
  }
  const dismissPreview = (event: PointerEvent<HTMLButtonElement> | FocusEvent<HTMLButtonElement>) => {
    previewControls?.hide(event.currentTarget)
  }
  const handlePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    intent.pointerHandlers.onPointerLeave()
    dismissPreview(event)
  }
  const handleBlur = (event: FocusEvent<HTMLButtonElement>) => {
    intent.onBlur()
    dismissPreview(event)
  }
  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    if (event.currentTarget.matches(":focus-visible")) {
      previewControls?.show(photos, event.currentTarget, 0, intent.preload)
    }
  }
  const handleClick = () => {
    previewControls?.hide()
    onOpen(photos[0])
  }

  return (
    <Button
      ref={attachButton}
      type="button"
      variant="link"
      aria-label={`${text} 사진 ${photos.length}장`}
      aria-haspopup="dialog"
      className="group inline h-auto rounded-xs border-0 p-0 align-baseline whitespace-normal text-brand select-auto [font:inherit] hover:no-underline focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
      {...intent.pointerHandlers}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onClick={handleClick}
    >
      <span className="underline decoration-current/42 decoration-1 underline-offset-3 group-hover:bg-brand/7 group-hover:decoration-current group-focus-visible:bg-brand/7 group-focus-visible:decoration-current">
        {text}
      </span>
    </Button>
  )
}
