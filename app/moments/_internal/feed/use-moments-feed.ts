import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react"

import {
  currentMomentsUrl,
  setVisit,
} from "../navigation/moments-navigation"
import type {
  FeedPage,
  MomentView,
} from "../photos"
import {
  useFeedHistory,
} from "../navigation/use-feed-history"
import {
  type Direction,
  useFeedRequests,
} from "../use-feed-requests"
import {
  jumpToTop,
  useFeedScroll,
} from "../scroll/use-feed-scroll"
import {
  useFeedViewer,
} from "../viewer/use-feed-viewer"
import type {
  MomentsFeedProps,
} from "../moments-feed"

import {
  type Feed,
  mergePages,
  startFeed,
} from "./model"

export function useMomentsFeed({
  initialView,
  initialPage,
  initialSelection,
  normalizeGridFallback,
}: MomentsFeedProps) {
  const [feed, setFeed] = useState(() => startFeed(initialView, initialPage))
  const feedRef = useRef(feed)
  const {
    page,
    view,
  } = feed

  const updateFeed = useCallback((nextFeed: Feed) => {
    feedRef.current = nextFeed
    setFeed(nextFeed)
  }, [])
  const commitFeed = (view: MomentView, page: FeedPage | null) => updateFeed(startFeed(view, page))

  const viewerOpen = useRef(Boolean(initialSelection))
  const onViewerOpenChange = (open: boolean) => {
    viewerOpen.current = open
  }

  const scroll = useFeedScroll(page, initialPage?.anchorKey)
  const {
    list,
    header,
    yearGroups,
    restoreAnchor,
    firstVisible,
    scrollToTop,
    cancelScrollToTop,
  } = scroll

  const mergePage = useCallback(
    (added: FeedPage, direction: Direction) => {
      const current = feedRef.current

      if (!current.page) {
        return false
      }

      const preserveAnchor = direction === "newer" && !viewerOpen.current

      if (preserveAnchor) {
        restoreAnchor(firstVisible())
      }

      updateFeed({
        ...current,
        page: mergePages(current.page, added, direction),
      })

      return true
    },
    [firstVisible, restoreAnchor, updateFeed]
  )

  const requests = useFeedRequests(feedRef, cancelScrollToTop, mergePage)
  const viewer = useFeedViewer({
    feed,
    feedRef,
    initialSelection,
    onOpenChange: onViewerOpenChange,
    scroll,
    requests,
  })

  useFeedHistory({
    initialGridFallback: normalizeGridFallback ? (initialPage?.anchorKey ?? null) : undefined,
    feedRef,
    commitFeed,
    scroll,
    viewer,
    requests,
  })

  const {
    loading,
    failure,
    pageLoads,
    prefetchView,
    replaceFeed,
    loadMore,
    dismissFailure,
  } = requests

  const switchLocation = () => {
    const anchor = firstVisible()
    const item = feedRef.current.page?.items.find((entry) => entry.key === anchor?.key)
    const params = item
      ? new URLSearchParams({
          moment: item.moment,
        })
      : new URLSearchParams()

    return {
      anchor,
      params,
    }
  }
  const readSwitchParams = useEffectEvent(() => switchLocation().params)
  const canPrefetchView =
    Boolean(page) &&
    !loading &&
    !failure &&
    !viewer.selection

  useEffect(() => {
    if (!canPrefetchView) {
      return
    }

    const alternateView = view === "grid" ? "essay" : "grid"
    const prefetchAlternateView = () => {
      prefetchView(alternateView, readSwitchParams())
    }

    prefetchAlternateView()
    window.addEventListener("scrollend", prefetchAlternateView)

    return () => {
      window.removeEventListener("scrollend", prefetchAlternateView)
    }
  }, [canPrefetchView, prefetchView, view])

  const switchView = (nextView: MomentView) => {
    if (loading) {
      return
    }

    const {
      page: currentPage,
      view: currentView,
    } = feedRef.current

    if (nextView === currentView && currentPage) {
      dismissFailure()

      return
    }

    if (!currentPage) {
      commitFeed(nextView, null)
    }

    const {
      anchor,
      params,
    } = switchLocation()

    replaceFeed({
      kind: "switch",
      view: nextView,
      params,
      commit: (page) => {
        const resolvedAnchor = page.anchorKey
          ? {
              key: page.anchorKey,
              offset: anchor?.offset,
            }
          : undefined

        setVisit(
          {
            view: nextView,
            anchor: resolvedAnchor,
          },
          currentMomentsUrl(nextView)
        )
        restoreAnchor(resolvedAnchor)
        viewer.restore()
        commitFeed(nextView, page)

        if (!resolvedAnchor) {
          jumpToTop()
        }
      },
    }).catch(console.error)
  }

  const loadLatest = () => {
    const {
      view,
      page,
    } = feedRef.current

    if (!page?.newerCursor) {
      return
    }

    replaceFeed({
      kind: "latest",
      view,
      params: new URLSearchParams(),
      commit: (latest) => {
        setVisit(
          {
            view,
          },
          currentMomentsUrl(view)
        )
        commitFeed(view, latest)
        jumpToTop()
      },
    }).catch(console.error)
  }

  const goToTop = () => {
    scrollToTop(feedRef.current.page?.newerCursor ? loadLatest : undefined)
  }

  const retryFeed = () => {
    if (!failure) {
      window.location.reload()

      return
    }

    if (failure.kind === "switch" && feedRef.current.page) {
      switchView(failure.view)

      return
    }

    replaceFeed(failure).catch(console.error)
  }

  const loadNewer = useCallback(() => {
    loadMore("newer").catch(console.error)
  }, [loadMore])
  const loadOlder = useCallback(() => {
    loadMore("older").catch(console.error)
  }, [loadMore])

  return {
    feed,
    list,
    header,
    yearGroups,
    viewer,
    loading,
    failure,
    pageLoads,
    switchView,
    goToTop,
    retryFeed,
    loadNewer,
    loadOlder,
  }
}
