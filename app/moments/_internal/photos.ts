export type { RequestState } from "@/components/request-status"

export interface Photo {
  key: string
  src: string
  alt: string
}

export type MomentView = "essay" | "grid"

export interface MomentPart {
  text: string
  files?: string[]
}

export interface FeedResult<Item> {
  items: Item[]
  newerCursor: string | null
  olderCursor: string | null
  anchorKey: string | null
}

export interface FeedItem {
  key: string
  moment: string
  year: number
  parts: MomentPart[]
  photos: Photo[]
}

export type FeedPage = FeedResult<FeedItem>

export interface FeedSnapshot {
  view: MomentView
  page: FeedPage | null
}
