import {
  useEffect,
} from "react"

import {
  preloadPhoto,
} from "../preload-photo"

import type {
  findViewerNavigation,
} from "./photo-neighbors"

export function usePreloadNeighbors({
  newer,
  older,
}: ReturnType<typeof findViewerNavigation>) {
  const previousSrc = newer === "loadMore" ? undefined : newer?.photo.src
  const nextSrc = older === "loadMore" ? undefined : older?.photo.src

  useEffect(() => {
    for (const src of new Set([previousSrc, nextSrc])) {
      if (src) {
        preloadPhoto(src)
      }
    }
  }, [previousSrc, nextSrc])
}
