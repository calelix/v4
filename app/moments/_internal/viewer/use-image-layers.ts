import {
  useState,
} from "react"

import type {
  Photo,
} from "../photos"

interface PhotoLayer {
  photo: Photo
  hasFailed: boolean
}

export function useViewerImageLayers(photo: Photo) {
  const [history, setHistory] = useState<{
    presented: PhotoLayer
    previous?: PhotoLayer
  }>()

  let presented = history?.presented
  let previous = history?.previous

  if (previous?.photo.src === photo.src) {
    const stored = previous
    previous = presented
    presented = stored
    setHistory({
      presented,
      previous,
    })
  }

  const layers = [previous, presented].filter((layer) => layer !== undefined)

  if (presented?.photo.src !== photo.src) {
    layers.push({
      photo,
      hasFailed: false,
    })
  }

  const retryImage = () => {
    setHistory((state) =>
      state?.previous
        ? {
            presented: state.previous,
          }
        : undefined
    )
  }

  const recordImageResult = (image: Photo, outcome: "loaded" | "failed") => {
    if (image.src !== photo.src) {
      return
    }

    setHistory((state) =>
      state?.presented.photo.src === image.src
        ? state
        : {
            presented: {
              photo: image,
              hasFailed: outcome === "failed",
            },
            previous: state?.presented,
          }
    )
  }

  return {
    layers,
    visibleSrc: presented?.photo.src,
    retryImage,
    recordImageResult,
  }
}
