import type {
  FeedPage,
  FeedSnapshot,
  MomentView,
} from "../photos"
import type {
  Direction,
} from "../use-feed-requests"

export interface Feed extends FeedSnapshot {
  startedWithPagination: boolean
}

export function startFeed(view: MomentView, page: FeedPage | null): Feed {
  return {
    view,
    page,
    startedWithPagination: Boolean(page?.newerCursor || page?.olderCursor),
  }
}

export function mergePages(current: FeedPage, added: FeedPage, direction: Direction): FeedPage {
  const existingKeys = new Set(current.items.map((item) => item.key))
  const newItems = added.items.filter((item) => !existingKeys.has(item.key))
  const isNewer = direction === "newer"
  const cursorKey = isNewer ? "newerCursor" : "olderCursor"

  return {
    ...current,
    items: isNewer ? [...newItems, ...current.items] : [...current.items, ...newItems],
    [cursorKey]: added[cursorKey],
  }
}
