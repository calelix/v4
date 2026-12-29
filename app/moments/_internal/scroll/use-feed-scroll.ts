import {
  useCallback,
  useLayoutEffect,
  useReducer,
  useRef,
} from "react"

import {
  useScrollToTop,
} from "@/hooks/use-scroll-to-top"

import type {
  FeedPage,
} from "../photos"

import {
  headerBottom,
  overlappingYearHeading,
  useStickyFeedHeader,
} from "./use-sticky-feed-header"

export { jumpToTop } from "@/hooks/use-scroll-to-top"

export interface Anchor {
  key: string
  offset?: number
}

const rowIdPrefix = "moments-item-"

export function momentRowId(key: string) {
  return rowIdPrefix + encodeURIComponent(key)
}

export function useFeedScroll(page: FeedPage | null, initialAnchor?: string | null) {
  const header = useRef<HTMLDivElement>(null)
  const yearGroups = useRef<HTMLDivElement>(null)
  const pendingAnchor = useRef<Anchor | null>(
    initialAnchor
      ? {
          key: initialAnchor,
        }
      : null
  )

  const [anchorRevision, scheduleAnchor] = useReducer((revision: number) => revision + 1, 0)
  const restoreAnchor = useCallback((anchor: Anchor | undefined) => {
    pendingAnchor.current = anchor ?? null

    if (anchor) {
      scheduleAnchor()
    }
  }, [])
  const hasPendingAnchor = useCallback(() => Boolean(pendingAnchor.current), [])

  const {
    scrollToTop,
    cancelScrollToTop,
  } = useScrollToTop()

  const locate = useCallback((key: string) => {
    return yearGroups.current?.querySelector<HTMLLIElement>(`#${CSS.escape(momentRowId(key))}`)
  }, [])

  const visibleTop = useCallback(() => {
    const boundary = header.current ? Math.max(0, headerBottom(header.current)) : 0

    return overlappingYearHeading(yearGroups.current, boundary)?.bottom ?? boundary
  }, [])

  const firstVisible = useCallback(() => {
    const visibleBoundary = visibleTop()
    const rows = yearGroups.current?.querySelectorAll(`:scope > section > ul > li[id^="${rowIdPrefix}"]`)

    for (const row of rows ?? []) {
      const bounds = row.getBoundingClientRect()
      const encodedKey = row.id.slice(rowIdPrefix.length)

      if (bounds.bottom > visibleBoundary && encodedKey) {
        return {
          key: decodeURIComponent(encodedKey),
          offset: bounds.top,
        }
      }
    }
  }, [visibleTop])

  const list = useStickyFeedHeader(header, yearGroups, cancelScrollToTop)

  useLayoutEffect(() => {
    const anchor = pendingAnchor.current

    if (!anchor) {
      return
    }

    const target = locate(anchor.key)

    if (!target) {
      return
    }

    pendingAnchor.current = null

    if (anchor.offset !== undefined) {
      window.scrollBy({
        top: target.getBoundingClientRect().top - anchor.offset,
        behavior: "instant",
      })
    } else {
      target.scrollIntoView({
        block: "center",
        behavior: "instant",
      })
    }
  }, [anchorRevision, page, locate])

  return {
    list,
    header,
    yearGroups,
    restoreAnchor,
    hasPendingAnchor,
    locate,
    firstVisible,
    visibleTop,
    scrollToTop,
    cancelScrollToTop,
  }
}
