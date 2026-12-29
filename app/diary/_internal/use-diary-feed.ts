import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  type DiaryFeed,
  isDiaryFeed,
} from "@/cloudflare/diary/feed-contract"
import type {
  RequestState,
} from "@/components/request-status"

interface EntriesState {
  items: DiaryFeed["items"]
  olderCursor: DiaryFeed["olderCursor"]
  status?: RequestState
}

export function useDiaryFeed(initialFeed: DiaryFeed) {
  const [feed, setFeed] = useState<EntriesState>(initialFeed)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => request.current?.abort()
  }, [])

  const loadOlder = useCallback(() => {
    const cursor = feed.olderCursor

    if (!cursor || request.current) {
      return
    }

    const controller = new AbortController()
    request.current = controller
    setFeed({
      ...feed,
      status: "loading",
    })

    fetchOlderPage(cursor, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) {
          setFeed({
            items: [...feed.items, ...page.items],
            olderCursor: page.olderCursor,
          })
        }
      })
      .finally(() => {
        if (request.current === controller) {
          request.current = null
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFeed({
            ...feed,
            status: "error",
          })
        }
      })
  }, [feed])

  return {
    feed,
    loadOlder,
  }
}

async function fetchOlderPage(cursor: string, signal: AbortSignal): Promise<DiaryFeed> {
  const params = new URLSearchParams({
    cursor,
  })
  const response = await fetch(`/api/diary/entries?${params}`, {
    signal,
  })
  const page: unknown = response.ok ? await response.json() : null

  if (!isDiaryFeed(page) || page.olderCursor === cursor) {
    throw new Error("Diary page unavailable.")
  }

  return page
}
