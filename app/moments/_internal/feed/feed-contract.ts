import type {
  FeedResult,
  MomentView,
  Photo,
} from "../photos"

interface FeedItemPhotoKeys {
  key: string
  photos: Pick<Photo, "key">[]
}

export function feedPath(view: MomentView, params: URLSearchParams) {
  const feed = view === "grid" ? "grid" : "posts"

  return `/api/moments/${feed}?${params}`
}

export function validateFeedPhotos(page: FeedResult<FeedItemPhotoKeys>, view: MomentView) {
  if (!Array.isArray(page?.items)) {
    throw new Error("Invalid moments feed items.")
  }

  for (const item of page.items) {
    const photos = item?.photos
    const hasValidPhotoKeys =
      Array.isArray(photos) &&
      photos.length > 0 &&
      photos.every((photo) => typeof photo?.key === "string" && photo.key.length > 0)

    if (!hasValidPhotoKeys) {
      throw new Error("Invalid moments feed photos.")
    }

    const hasInvalidGridPhotos = view === "grid" && (photos.length !== 1 || photos[0].key !== item.key)

    if (hasInvalidGridPhotos) {
      throw new Error("Invalid moments grid item photos.")
    }
  }
}
