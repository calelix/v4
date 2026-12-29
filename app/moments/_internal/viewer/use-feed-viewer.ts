import {
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  type Selection,
  currentMomentsUrl,
  getVisit,
  readCurrentAddress,
  setVisit,
} from "../navigation/moments-navigation"
import type {
  FeedSnapshot,
  MomentView,
  RequestState,
} from "../photos"
import type {
  Direction,
  useFeedRequests,
} from "../use-feed-requests"
import type {
  useFeedScroll,
} from "../scroll/use-feed-scroll"

import {
  findViewerNavigation,
  gridNeighbor,
} from "./photo-neighbors"
import {
  usePhotoButtonFocus,
} from "./use-photo-button-focus"
import {
  usePreloadNeighbors,
} from "./use-preload-neighbors"

interface ViewerState {
  selection?: Selection
  opener?: Selection
  moved: boolean
}

interface PageLoad {
  status: RequestState
  direction: Direction
  selection: Selection
}

interface ViewerOptions {
  feed: FeedSnapshot
  feedRef: RefObject<FeedSnapshot>
  initialSelection?: Selection
  onOpenChange: (open: boolean) => void
  scroll: Pick<ReturnType<typeof useFeedScroll>, "cancelScrollToTop" | "firstVisible" | "restoreAnchor">
  requests: Pick<ReturnType<typeof useFeedRequests>, "loadMore" | "cancelReplacement">
}

export function useFeedViewer({
  feed,
  feedRef,
  initialSelection,
  onOpenChange,
  scroll,
  requests: {
    loadMore,
    cancelReplacement,
  },
}: ViewerOptions) {
  const [viewer, setViewer] = useState<ViewerState>(() => ({
    selection: initialSelection,
    moved: false,
  }))
  const [pageLoad, setPageLoad] = useState<PageLoad>()
  const pendingLoad = useRef<PageLoad | null>(null)
  const navigation = findViewerNavigation(feed, viewer.selection)
  usePreloadNeighbors(navigation)

  const isLoading = pageLoad?.status === "loading"
  const isError = pageLoad?.status === "error"
  const {
    rememberButton,
    finalFocus,
    registerPhotoButton,
  } = usePhotoButtonFocus()

  useEffect(() => {
    return () => {
      pendingLoad.current = null
    }
  }, [])

  const clearLoad = () => {
    pendingLoad.current = null
    setPageLoad(undefined)
  }

  const restore = (selection?: Selection, opener?: Selection, focusPhoto?: string) => {
    clearLoad()
    rememberButton(focusPhoto)
    onOpenChange(Boolean(selection))
    setViewer({
      selection,
      opener,
      moved: false,
    })
  }

  const restoreOpener = (opener: Selection | undefined) => {
    setViewer((current) => ({
      ...current,
      opener,
    }))
  }

  const open = (selection: Selection) => {
    const {
      view,
      page,
    } = feedRef.current

    if (!page) {
      return
    }

    let replaceUrl: string | undefined

    if (cancelReplacement()) {
      const address = readCurrentAddress()
      const shouldResetUrl =
        address.view !== view ||
        Boolean(address.selection) ||
        (view === "essay" &&
          Boolean(address.key) &&
          !page.items.some((item) => item.key === address.key))

      if (shouldResetUrl) {
        replaceUrl = currentMomentsUrl(view)
      }
    }

    scroll.cancelScrollToTop()

    if (!viewer.selection && window.location.pathname === "/moments") {
      setVisit(
        {
          view,
          anchor: scroll.firstVisible(),
        },
        replaceUrl
      )
    }

    const opener = view === "essay" ? selection : undefined
    setVisit(
      {
        view,
        opened: true,
        opener,
      },
      currentMomentsUrl(view, selection),
      "push"
    )
    restore(selection, opener)
  }

  const close = () => {
    clearLoad()

    const {
      view,
    } = feedRef.current
    const visit = getVisit()

    if (visit?.opened && visit.view === view) {
      window.history.back()

      return
    }

    const {
      selection,
      moved,
    } = viewer
    const shouldKeepScrollPosition = view === "grid" && !moved
    const anchor = shouldKeepScrollPosition
      ? scroll.firstVisible()
      : selection && {
          key: selection.key,
        }

    setVisit(
      {
        view,
        anchor,
      },
      currentMomentsUrl(view, {
        key: selection?.key,
      })
    )
    scroll.restoreAnchor(shouldKeepScrollPosition ? undefined : anchor)
    restore(undefined, undefined, selection?.photo)
  }

  const changeSelection = (view: MomentView, selection: Selection) => {
    setVisit(getVisit(), currentMomentsUrl(view, selection))
    clearLoad()
    setViewer((current) => ({
      ...current,
      selection,
      moved: true,
    }))
  }

  const move = async (direction: Direction) => {
    const {
      selection,
    } = viewer

    if (!selection || pendingLoad.current !== null) {
      return
    }

    const currentFeed = feedRef.current
    const destination = findViewerNavigation(currentFeed, selection)[direction]

    if (!destination) {
      return
    }

    if (destination !== "loadMore") {
      changeSelection(currentFeed.view, destination.selection)

      return
    }

    const pending: PageLoad = {
      status: "loading",
      direction,
      selection,
    }
    pendingLoad.current = pending
    setPageLoad(pending)

    try {
      const added = await loadMore(direction)

      if (pendingLoad.current !== pending) {
        return
      }

      if (!added) {
        pendingLoad.current = null
        setPageLoad({
          ...pending,
          status: "error",
        })

        return
      }

      const items = feedRef.current.page?.items ?? []
      const index = items.findIndex((item) => item.key === selection.key)
      const next = index >= 0 ? gridNeighbor(items, index, direction) : undefined

      if (next) {
        changeSelection(currentFeed.view, next.selection)
      }
    } finally {
      if (pendingLoad.current === pending) {
        clearLoad()
      }
    }
  }

  const retry = () => {
    const canRetry = isError && pageLoad.selection === viewer.selection

    if (canRetry) {
      move(pageLoad.direction).catch(console.error)
    }
  }

  const {
    photo,
    newer,
    older,
  } = navigation

  const previousPhoto = () => {
    move("newer").catch(console.error)
  }
  const nextPhoto = () => {
    move("older").catch(console.error)
  }

  return {
    selection: viewer.selection,
    photo,
    status: pageLoad?.status,
    onPrevious: !isLoading && newer ? previousPhoto : undefined,
    onNext: !isLoading && older ? nextPhoto : undefined,
    open,
    close,
    retry,
    finalFocus,
    registerPhotoButton,
    restore,
    restoreOpener,
    clearLoad,
    opener: viewer.opener,
    moved: viewer.moved,
  }
}
