import {
  getImageProps,
} from "next/image"

import {
  queryOptions,
} from "@tanstack/react-query"

import type {
  Photo,
} from "../photos"

export const previewImageDimensions = {
  width: 280,
  height: 220,
  sizes: "(max-width: 360px) 75vw, 270px",
}

export interface LoadedPreviewImage {
  src: string
  unoptimized: boolean
}

export function previewQueryScope(galleryId: string) {
  return ["moments", "essay-preview", galleryId] as const
}

export function previewQueries(galleryId: string, photos: Photo[]) {
  return photos.slice(0, 3).map(
    ({
      src,
    }) =>
      queryOptions({
        queryKey: [...previewQueryScope(galleryId), src] as const,
        staleTime: ({
          state,
        }) => (state.data ? Infinity : 0),
        gcTime: Infinity,
        retry: false,
        networkMode: "always",
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        queryFn: async () => {
          try {
            return (await loadPreviewImage(src, false)) ?? (await loadPreviewImage(src, true))
          } catch (error) {
            console.error(error)

            return null
          }
        },
      })
  )
}

function loadPreviewImage(src: string, unoptimized: boolean) {
  return new Promise<LoadedPreviewImage | null>((resolve) => {
    const {
      props,
    } = getImageProps({
      ...previewImageDimensions,
      alt: "",
      src,
      unoptimized,
    })
    const image = new window.Image()
    image.onload = () =>
      resolve({
        src,
        unoptimized,
      })
    image.onerror = () => resolve(null)
    image.sizes = props.sizes ?? ""
    image.srcset = props.srcSet ?? ""
    image.src = props.src
  })
}
