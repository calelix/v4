import {
  useCallback,
} from "react"

import {
  Button,
} from "@/components/ui/button"

import type {
  Photo,
} from "../photos"
import type {
  RegisterPhotoButton,
} from "../viewer/use-photo-button-focus"

import {
  usePhotoIntent,
} from "./use-photo-intent"
import {
  PhotoThumbnail,
} from "./photo-thumbnail"

interface GridPhotoProps {
  photo: Photo
  eager: boolean
  onOpen: (photo: Photo) => void
  registerPhotoButton: RegisterPhotoButton
}

export function GridPhoto({
  photo,
  eager,
  onOpen,
  registerPhotoButton,
}: GridPhotoProps) {
  const intent = usePhotoIntent(photo.src)
  const photoKey = photo.key
  const attachButton = useCallback(
    (button: HTMLButtonElement | null) => {
      if (button) {
        return registerPhotoButton(photoKey, button)
      }
    },
    [photoKey, registerPhotoButton]
  )
  const handleClick = () => onOpen(photo)

  return (
    <Button
      ref={attachButton}
      type="button"
      variant="link"
      aria-label={photo.alt + " 크게 보기"}
      aria-haspopup="dialog"
      {...intent.pointerHandlers}
      onPointerEnter={intent.onPointerEnter}
      onFocus={intent.onFocus}
      onBlur={intent.onBlur}
      onClick={handleClick}
      className="relative block aspect-4/3 h-auto w-full overflow-hidden photo-thumbnail! border-0 bg-muted p-0 whitespace-normal text-inherit select-auto [font:inherit] hover:no-underline focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <PhotoThumbnail key={photo.src} photo={photo} eager={eager} />
    </Button>
  )
}
