import type {
  Ref,
} from "react"

import Image from "next/image"

import {
  useQueries,
} from "@tanstack/react-query"

import {
  cn,
} from "@/lib/utils"

import type {
  Photo,
} from "../photos"

import {
  type LoadedPreviewImage,
  previewImageDimensions,
  previewQueries,
} from "./preview-query"

interface PreviewStackProps {
  galleryId: string
  photos: Photo[]
  ref: Ref<HTMLDivElement>
}

export function PreviewStack({
  galleryId,
  photos,
  ref,
}: PreviewStackProps) {
  const images = useQueries({
    queries: previewQueries(galleryId, photos),
    combine: loadedImages,
  })

  const hasMultipleImages = images.length > 1

  if (!images.length) {
    return null
  }

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed top-(--moments-preview-top) left-(--moments-preview-left) z-30 grid h-(--moments-preview-height) w-(--moments-preview-width) origin-center place-items-center motion-safe:[translate:var(--moments-preview-drift-x,0px)_var(--moments-preview-drift-y,0px)] motion-safe:transition-[opacity,scale,translate] motion-safe:duration-300 motion-safe:starting:scale-95 motion-safe:starting:opacity-0"
      aria-hidden="true"
      inert
    >
      {images.map(
        (
          {
            src,
            unoptimized,
          },
          index
        ) => (
          <div
            key={src}
            className={cn(
              "col-start-1 row-start-1 grid place-items-center rounded-xs border border-border bg-card p-2 pb-3 shadow-xl",
              "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out",
              hasMultipleImages ? "max-w-2/3" : "max-w-5/6",
              index === 0 && "z-3",
              index === 0 && hasMultipleImages && "[translate:-7%_1%] motion-safe:[rotate:-3deg]",
              index === 1 && "z-2 [translate:20%_-8%] motion-safe:[rotate:6deg]",
              index === 2 && "z-1 [translate:-20%_9%] motion-safe:[rotate:-6deg]"
            )}
          >
            <Image
              {...previewImageDimensions}
              alt=""
              src={src}
              unoptimized={unoptimized}
              loading="eager"
              className="block h-auto max-h-[calc(var(--moments-preview-height)-28px)] w-auto max-w-full bg-muted object-contain"
            />
          </div>
        )
      )}
    </div>
  )
}

function loadedImages(
  results: {
    data?: LoadedPreviewImage | null
  }[]
) {
  return results.flatMap(
    ({
      data,
    }) => data ?? []
  )
}
