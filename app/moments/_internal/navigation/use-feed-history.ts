import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
} from "react"

import type {
  FeedPage,
  FeedSnapshot,
  MomentView,
} from "../photos"
import type {
  useFeedRequests,
} from "../use-feed-requests"
import {
  type Anchor,
  type useFeedScroll,
  jumpToTop,
} from "../scroll/use-feed-scroll"
import type {
  useFeedViewer,
} from "../viewer/use-feed-viewer"
import {
  useScrollVisit,
} from "../scroll/use-scroll-visit"

import {
  anchorQuery,
  availableSelection,
  currentMomentsUrl,
  getVisit,
  readCurrentAddress,
  getHistoryRestoration,
  setVisit,
} from "./moments-navigation"

const restoredReloads = new WeakSet<PerformanceNavigationTiming>()

interface HistoryOptions {
  initialGridFallback: string | null | undefined
  feedRef: RefObject<FeedSnapshot>
  commitFeed: (view: MomentView, page: FeedPage) => void
  scroll: ReturnType<typeof useFeedScroll>
  viewer: Pick<
    ReturnType<typeof useFeedViewer>,
    "selection" | "opener" | "moved" | "restore" | "restoreOpener" | "clearLoad"
  >
  requests: Pick<ReturnType<typeof useFeedRequests>, "replaceFeed" | "restoreCurrentPage">
}

export function useFeedHistory({
  initialGridFallback,
  feedRef,
  commitFeed,
  scroll,
  viewer,
  requests: {
    replaceFeed,
    restoreCurrentPage,
  },
}: HistoryOptions) {
  const {
    cancelScrollToTop,
    restoreAnchor,
  } = scroll

  const restoreFromHistory = useEffectEvent(() => {
    cancelScrollToTop()

    if (window.location.pathname !== "/moments") {
      return
    }

    viewer.clearLoad()

    const address = readCurrentAddress()
    const visit = getVisit()

    if (address.needsNormalization) {
      setVisit(
        visit,
        currentMomentsUrl(address.view, {
          key: address.key,
          photo: address.selection?.photo,
        })
      )
    }

    const currentFeed = feedRef.current
    const {
      anchor,
      gridCloseKey,
      focusPhoto,
      canUseCurrentPage,
    } = getHistoryRestoration(address, visit, currentFeed, viewer)

    const applyRestoration = (restoredAnchor: Anchor | undefined, page: FeedPage | null) => {
      const selection = availableSelection(page, address.selection)
      const selectionUnavailable = Boolean(address.selection && !selection)
      const addressAnchorUnavailable = Boolean(address.key && !restoredAnchor)

      if (selectionUnavailable || addressAnchorUnavailable) {
        setVisit(
          {
            view: address.view,
            anchor: restoredAnchor,
          },
          currentMomentsUrl(address.view, {
            key: restoredAnchor?.key,
          })
        )
      } else if (gridCloseKey) {
        setVisit({
          view: "grid",
          anchor: restoredAnchor,
        })
      }

      viewer.restore(selection, selection && visit?.opened ? visit.opener : undefined, focusPhoto)
      restoreAnchor(restoredAnchor)

      if (!restoredAnchor) {
        jumpToTop()
      }
    }

    if (canUseCurrentPage) {
      restoreCurrentPage()
      applyRestoration(anchor, currentFeed.page)

      return
    }

    replaceFeed({
      kind: "history",
      view: address.view,
      params: anchorQuery(address.view, anchor?.key),
      commit: (page) => {
        const restoredAnchor =
          page.anchorKey && anchor
            ? {
                ...anchor,
                key: page.anchorKey,
              }
            : undefined
        applyRestoration(restoredAnchor, page)
        commitFeed(address.view, page)
      },
    }).catch(console.error)
  })

  const initialFallbackKey = useRef(initialGridFallback)
  const firstReload = useRef<boolean>(undefined)
  const initializeHistory = useEffectEvent(() => {
    const visit = getVisit()
    const fallbackKey = initialFallbackKey.current
    firstReload.current ??= isFirstReload()

    if (fallbackKey !== undefined) {
      const initialHref = window.location.href
      const anchor = fallbackKey
        ? {
            key: fallbackKey,
          }
        : undefined

      return window.requestAnimationFrame(() => {
        if (window.location.href === initialHref) {
          setVisit(
            {
              view: "grid",
              anchor,
            },
            currentMomentsUrl("grid")
          )
        }
      })
    }

    if (!firstReload.current) {
      if (visit) {
        restoreFromHistory()
      }

      return
    }

    const address = readCurrentAddress()
    let reloadFrameId: number | undefined

    if (visit?.opened && address.selection) {
      viewer.restoreOpener(visit.opener)
    } else {
      reloadFrameId = window.requestAnimationFrame(() => {
        if (window.location.pathname === "/moments" && getVisit() === visit) {
          setVisit(undefined)
        }
      })
    }

    if (!address.key) {
      jumpToTop()
    }

    return reloadFrameId
  })

  useEffect(() => {
    const initialVisitFrameId = initializeHistory()
    const previousScrollRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = "manual"

    const handlePop = () => restoreFromHistory()

    window.addEventListener("popstate", handlePop)

    return () => {
      if (initialVisitFrameId !== undefined) {
        window.cancelAnimationFrame(initialVisitFrameId)
      }

      window.history.scrollRestoration = previousScrollRestoration
      window.removeEventListener("popstate", handlePop)
    }
  }, [])

  useScrollVisit(feedRef, Boolean(viewer.selection), scroll)
}

function isFirstReload() {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
  const isMomentsReload = navigation?.type === "reload" && new URL(navigation.name).pathname === "/moments"

  if (!isMomentsReload || restoredReloads.has(navigation)) {
    return false
  }

  restoredReloads.add(navigation)

  return true
}
