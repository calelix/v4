import type {
  Selection,
} from "../navigation/moments-navigation"
import type {
  FeedPage,
  FeedSnapshot,
} from "../photos"
import type {
  Direction,
} from "../use-feed-requests"

const photoOffsets = {
  newer: -1,
  older: 1,
}

export function findViewerNavigation(
  {
    view,
    page,
  }: FeedSnapshot,
  selection: Selection | undefined
) {
  if (!page || !selection) {
    return {}
  }

  const {
    items,
    newerCursor,
    olderCursor,
  } = page
  const itemIndex = items.findIndex((item) => item.key === selection.key)
  const item = items[itemIndex]
  const photoIndex = item?.photos.findIndex((photo) => photo.key === selection.photo) ?? -1
  const photo = item?.photos[photoIndex]

  if (!photo) {
    return {}
  }

  const destination = (direction: Direction): Selection | "loadMore" | undefined => {
    if (view === "essay") {
      const neighbor = item.photos[photoIndex + photoOffsets[direction]]

      return (
        neighbor && {
          key: item.key,
          photo: neighbor.key,
        }
      )
    }

    const neighbor = gridNeighbor(items, itemIndex, direction)
    const cursor = direction === "newer" ? newerCursor : olderCursor

    return neighbor ?? (cursor ? "loadMore" : undefined)
  }

  return {
    photo,
    newer: destination("newer"),
    older: destination("older"),
  }
}

export function gridNeighbor(items: FeedPage["items"], index: number, direction: Direction) {
  const item = items[index + photoOffsets[direction]]
  const photo = item?.photos[0]

  if (item && photo) {
    return {
      key: item.key,
      photo: photo.key,
    }
  }
}
