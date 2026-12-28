import {
  type RefObject,
  useEffect,
  useEffectEvent,
} from "react"

import {
  currentMomentsUrl,
  getVisit,
  readCurrentAddress,
  setVisit,
} from "../navigation/moments-navigation"
import type {
  FeedSnapshot,
} from "../photos"

import type {
  useFeedScroll,
} from "./use-feed-scroll"

const scrollVisitDelayMs = 350
const scrollVisitOffsetThresholdPx = 8

export function useScrollVisit(
  feedRef: RefObject<FeedSnapshot>,
  viewerOpen: boolean,
  {
    firstVisible,
    hasPendingAnchor,
    locate,
    visibleTop,
  }: Pick<ReturnType<typeof useFeedScroll>, "firstVisible" | "hasPendingAnchor" | "locate" | "visibleTop">
) {
  const saveScrollVisit = useEffectEvent(() => {
    const {
      view,
      page,
    } = feedRef.current

    const shouldSkipSave =
      !page ||
      viewerOpen ||
      hasPendingAnchor() ||
      window.location.pathname !== "/moments"

    if (shouldSkipSave) {
      return
    }

    const address = readCurrentAddress()
    const anchorBounds = view === "essay" && address.key ? locate(address.key)?.getBoundingClientRect() : undefined
    const isAnchorOffscreen =
      anchorBounds && (anchorBounds.bottom <= visibleTop() || anchorBounds.top >= window.innerHeight)
    const anchor = firstVisible()
    const lastAnchor = getVisit()?.anchor
    const offsetChange = Math.abs((lastAnchor?.offset ?? 0) - (anchor?.offset ?? 0))

    const hasAnchorChanged = lastAnchor?.key !== anchor?.key || offsetChange >= scrollVisitOffsetThresholdPx

    if (isAnchorOffscreen || hasAnchorChanged) {
      setVisit(
        {
          view,
          anchor,
        },
        isAnchorOffscreen ? currentMomentsUrl(view) : undefined
      )
    }
  })

  useEffect(() => {
    let timer: number | undefined

    const queueScroll = () => {
      if (timer !== undefined) {
        return
      }

      timer = window.setTimeout(() => {
        timer = undefined
        saveScrollVisit()
      }, scrollVisitDelayMs)
    }

    const saveBeforeNavigation = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null

      const hasModifier =
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey

      if (link && !hasModifier) {
        saveScrollVisit()
      }
    }

    window.addEventListener("scroll", queueScroll, {
      passive: true,
    })
    window.addEventListener("click", saveBeforeNavigation, true)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("scroll", queueScroll)
      window.removeEventListener("click", saveBeforeNavigation, true)
    }
  }, [])
}
