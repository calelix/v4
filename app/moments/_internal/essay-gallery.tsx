import {
  use,
  useCallback,
  useMemo,
} from "react"

import {
  inView,
} from "motion"

import {
  EssayPreviewContext,
} from "./essay-preview"
import {
  PhotoWord,
} from "./gallery/photo-word"
import type {
  FeedItem,
  Photo,
} from "./photos"
import type {
  RegisterPhotoButton,
} from "./viewer/use-photo-button-focus"

interface EssayGalleryProps {
  item: FeedItem
  onOpen: (photo: Photo) => void
  registerPhotoButton: RegisterPhotoButton
}

export function EssayGallery({
  item,
  onOpen,
  registerPhotoButton,
}: EssayGalleryProps) {
  const previewControls = use(EssayPreviewContext)
  const linkedParts = useMemo(() => linkPhotosToWords(item.parts, item.photos), [item.parts, item.photos])

  const observeSentence = useCallback(
    (element: HTMLParagraphElement | null) => {
      const canWarmPreviews =
        previewControls &&
        element &&
        typeof IntersectionObserver !== "undefined" &&
        window.matchMedia("(any-hover: hover)").matches

      if (!canWarmPreviews) {
        return
      }

      return inView(
        element,
        () => {
          for (const part of linkedParts) {
            previewControls.warm(part.photos)
          }
        },
        {
          margin: "240px",
        }
      )
    },
    [previewControls, linkedParts]
  )

  return (
    <p ref={observeSentence} className="leading-relaxed wrap-anywhere break-keep">
      {linkedParts.map(
        (
          {
            text,
            photos,
          },
          index
        ) =>
          photos.length ? (
            <PhotoWord
              key={index}
              text={text}
              photos={photos}
              onOpen={onOpen}
              registerPhotoButton={registerPhotoButton}
            />
          ) : (
            <span key={index}>{text}</span>
          )
      )}
    </p>
  )
}

function linkPhotosToWords(parts: FeedItem["parts"], photos: Photo[]) {
  const photosByKey = new Map(photos.map((photo) => [photo.key, photo]))

  return parts.map(
    ({
      text,
      files,
    }) => ({
      text,
      photos: files?.flatMap((file) => photosByKey.get(file) ?? []) ?? [],
    })
  )
}
