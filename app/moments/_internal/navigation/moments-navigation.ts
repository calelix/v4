import type {
  FeedSnapshot,
  MomentView,
} from "../photos"
import type {
  Anchor,
} from "../scroll/use-feed-scroll"

import {
  type Selection,
  type MomentTarget,
  momentsUrl,
  readAddress,
} from "./address"

export { type Selection, anchorQuery, availableSelection, feedQueries, momentsUrl, readAddress } from "./address"

interface Visit {
  view: MomentView
  anchor?: Anchor
  opened?: boolean
  opener?: Selection
}

export function currentMomentsUrl(view: MomentView, target?: MomentTarget) {
  return momentsUrl(new URLSearchParams(window.location.search), view, target)
}

export function getVisit(): Visit | undefined {
  return window.history.state?.moments
}

export function setVisit(visit: Visit | undefined, url?: string, mode: "replace" | "push" = "replace") {
  const state = visit
    ? {
        moments: visit,
      }
    : null
  const href = url === undefined ? undefined : url + window.location.hash

  if (mode === "push") {
    window.history.pushState(state, "", href)
  } else {
    window.history.replaceState(state, "", href)
  }
}

export function readCurrentAddress() {
  return readAddress(new URLSearchParams(window.location.search))
}

export function getHistoryRestoration(
  address: ReturnType<typeof readAddress>,
  visit: Visit | undefined,
  currentFeed: FeedSnapshot,
  viewer: {
    selection?: Selection
    opener?: Selection
    moved: boolean
  }
) {
  const staysInCurrentView = currentFeed.view === address.view
  const closingSelection = staysInCurrentView && !address.selection ? viewer.selection : undefined
  const isGrid = currentFeed.view === "grid"
  const gridCloseKey = isGrid && viewer.moved ? closingSelection?.key : undefined
  const anchor = resolveHistoryAnchor(address, gridCloseKey, visit)
  const focusSelection = isGrid ? closingSelection : (viewer.opener ?? closingSelection)
  const currentPage = staysInCurrentView ? currentFeed.page : null
  const canUseCurrentPage =
    currentPage !== null &&
    (anchor ? currentPage.items.some((item) => item.key === anchor.key) : !currentPage.newerCursor)

  return {
    anchor,
    gridCloseKey,
    focusPhoto: closingSelection ? focusSelection?.photo : undefined,
    canUseCurrentPage,
  }
}

function resolveHistoryAnchor(
  address: ReturnType<typeof readAddress>,
  gridCloseKey: string | undefined,
  visit: Visit | undefined
): Anchor | undefined {
  const addressAnchor = address.key
    ? {
        key: address.key,
      }
    : undefined

  if (address.selection && addressAnchor) {
    return addressAnchor
  }

  if (gridCloseKey) {
    return {
      key: gridCloseKey,
    }
  }

  const savedAnchor = visit?.view === address.view ? visit.anchor : undefined

  return savedAnchor ?? addressAnchor
}
