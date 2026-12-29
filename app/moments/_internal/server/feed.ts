import "server-only"

import type {
  FeedItem,
  FeedResult,
  MomentView,
  Photo,
} from "../photos"
import {
  feedPath,
  validateFeedPhotos,
} from "../feed/feed-contract"

import {
  fetchWorker,
  requireWorkerSettings,
} from "./worker"

interface StoredPhoto {
  key: string
  etag: string
}

type StoredFeedItem = Omit<FeedItem, "photos"> & {
  photos: StoredPhoto[]
}

export async function getFeed(view: MomentView, params: URLSearchParams) {
  const settings = requireWorkerSettings()
  const response = await fetchWorker(settings, feedPath(view, params))
  const isMissingOrInvalidFeed = response.status === 404 || response.status === 400

  if (isMissingOrInvalidFeed) {
    return {
      status: response.status,
      data: null,
    }
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch the moments feed from the Worker (HTTP ${response.status}).`)
  }

  const storedPage: FeedResult<StoredFeedItem> = await response.json()
  validateFeedPhotos(storedPage, view)

  const items = storedPage.items.map((item) => ({
    ...item,
    photos: item.photos.map((photo) => toPhoto(photo, settings.origin)),
  }))

  return {
    status: 200,
    data: {
      ...storedPage,
      items,
    },
  }
}

function toPhoto(
  {
    key,
    etag,
  }: StoredPhoto,
  origin: URL
): Photo {
  const path = key.split("/").map(encodeURIComponent).join("/")
  const version = new URLSearchParams({
    v: etag,
  })
  const src =
    process.env.NODE_ENV === "development"
      ? `/api/moments/images/${path}?${version}`
      : new URL(`/moments/${path}?${version}`, origin).href

  const filename = key.slice(key.lastIndexOf("/") + 1)
  const alt = `사진 ${filename.replace(/\.[^.]+$/, "")}`

  return {
    key,
    src,
    alt,
  }
}
