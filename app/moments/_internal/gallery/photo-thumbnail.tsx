import {
  useState,
} from "react"

import Image from "next/image"

import type {
  Photo,
} from "../photos"

type ThumbnailSource = "optimized" | "original" | "failed"

interface PhotoThumbnailProps {
  photo: Photo
  eager: boolean
}

export function PhotoThumbnail({
  photo,
  eager,
}: PhotoThumbnailProps) {
  const [source, setSource] = useState<ThumbnailSource>("optimized")
  const [isLoaded, setIsLoaded] = useState(false)

  const hasFailed = source === "failed"

  if (hasFailed) {
    return (
      <span role="img" aria-label={photo.alt} className="grid size-full place-items-center bg-muted p-2 text-sm">
        사진을 표시할 수 없습니다.
      </span>
    )
  }

  const isOriginalSource = source === "original"
  const handleLoad = () => setIsLoaded(true)
  const handleError = () => setSource(isOriginalSource ? "failed" : "original")

  return (
    <>
      {!isLoaded && <span aria-hidden="true" className="absolute inset-0 bg-foreground/10 motion-safe:animate-pulse" />}
      <Image
        src={photo.src}
        unoptimized={isOriginalSource}
        alt={photo.alt}
        fill
        sizes="(width < 40rem) calc(50vw - 1.5rem), (width < 960px) 33vw, 288px"
        loading={eager ? "eager" : "lazy"}
        onError={handleError}
        onLoad={handleLoad}
        className="object-cover hover:scale-105 motion-safe:transition-transform motion-safe:duration-300"
      />
    </>
  )
}
