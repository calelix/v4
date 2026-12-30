import {
  useEffect,
} from "react"

import {
  preloadPhoto,
} from "../preload-photo"

import type {
  findViewerNavigation,
} from "./photo-neighbors"

export function usePreloadNeighbors(
  {
    newer,
    older,
  }: ReturnType<typeof findViewerNavigation>,
  ready: boolean
) {
  const previousSrc = newer === "loadMore" ? undefined : newer?.photo.src
  const nextSrc = older === "loadMore" ? undefined : older?.photo.src

  useEffect(() => {
    if (!ready) {
      return
    }

    const images: HTMLImageElement[] = []

    for (const src of new Set([previousSrc, nextSrc])) {
      if (src) {
        const image = preloadPhoto(src)

        if (image) {
          images.push(image)
        }
      }
    }

    return () => {
      for (const image of images) {
        if (!image.complete) {
          image.removeAttribute("src")
        }
      }
    }
  }, [previousSrc, nextSrc, ready])
}
