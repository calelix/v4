import type {
  MouseEvent,
} from "react"

import Image from "next/image"

import {
  Button,
} from "@/components/ui/button"
import {
  cn,
} from "@/lib/utils"

import type {
  Photo,
} from "../photos"

import {
  useCanvasInteraction,
} from "./use-canvas-interaction"
import {
  useViewerImageLayers,
} from "./use-image-layers"
import {
  usePreloadNeighbors,
} from "./use-preload-neighbors"
import type {
  findViewerNavigation,
} from "./photo-neighbors"

interface ViewerCanvasProps {
  photo: Photo
  navigation: ReturnType<typeof findViewerNavigation>
  onPrevious?: () => void
  onNext?: () => void
  onClose: () => void
}

export function ViewerCanvas({
  photo,
  navigation,
  onPrevious,
  onNext,
  onClose,
}: ViewerCanvasProps) {
  const {
    layers,
    visibleSrc,
    retryImage,
    recordImageResult,
  } = useViewerImageLayers(photo)
  usePreloadNeighbors(
    navigation,
    visibleSrc === photo.src && !layers.find((layer) => layer.photo.src === photo.src)?.hasFailed
  )
  const canvasHandlers = useCanvasInteraction({
    onPrevious,
    onNext,
    onClose,
  })
  const handleRetryClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    retryImage()
  }

  return (
    <div className="relative min-h-0 flex-1 touch-pan-y" {...canvasHandlers}>
      {layers.map((layer) => {
        const image = layer.photo
        const isSelected = photo.src === image.src
        const isVisible = visibleSrc === image.src

        const handleLoad = () => recordImageResult(image, "loaded")
        const handleError = () => recordImageResult(image, "failed")

        return (
          <div
            key={image.src}
            aria-hidden={!isSelected}
            className={cn(
              "absolute inset-0 motion-safe:transition-opacity motion-safe:duration-100 motion-safe:ease-in-out",
              isVisible ? "opacity-100 starting:opacity-0" : "pointer-events-none opacity-0"
            )}
          >
            {layer.hasFailed ? (
              <div className="grid h-full place-content-center justify-items-center gap-2 bg-muted p-2 text-sm">
                <span role="img" aria-label={image.alt}>
                  사진을 표시할 수 없습니다.
                </span>
                {isSelected && (
                  <Button
                    variant="link"
                    type="button"
                    className="min-h-11 rounded-sm px-2 underline focus-visible:outline-2"
                    onClick={handleRetryClick}
                  >
                    다시 시도
                  </Button>
                )}
              </div>
            ) : (
              <Image
                src={image.src}
                alt={isSelected ? image.alt : ""}
                fill
                unoptimized
                loading="eager"
                draggable={false}
                className="object-contain"
                onLoad={handleLoad}
                onError={handleError}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
