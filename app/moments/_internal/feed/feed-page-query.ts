import {
  queryOptions,
} from "@tanstack/react-query"

import type {
  FeedPage,
  MomentView,
} from "../photos"

import {
  feedPath,
  validateFeedPhotos,
} from "./feed-contract"

const feedRequestTimeoutMs = 10_000

export function feedQueryScope(scope: string) {
  return ["moments", "feed", scope] as const
}

export function feedPageQuery(scope: string, view: MomentView, params: URLSearchParams) {
  const hasAnchor = params.has("moment") || params.has("photo")
  const url = feedPath(view, params)

  return queryOptions({
    queryKey: [...feedQueryScope(scope), url] as const,
    queryFn: async ({
      signal,
    }): Promise<FeedPage | null> => {
      const controller = new AbortController()
      const abort = () => controller.abort(signal.reason)
      signal.addEventListener("abort", abort, {
        once: true,
      })
      const timeout = setTimeout(() => {
        controller.abort(new DOMException("Moments feed request timed out", "TimeoutError"))
      }, feedRequestTimeoutMs)

      try {
        const response = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        })
        const unavailable = response.status === 404 || (response.status === 400 && hasAnchor)

        if (unavailable) {
          return null
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch the moments feed from the API (HTTP ${response.status}).`)
        }

        const page: FeedPage = await response.json()
        validateFeedPhotos(page, view)

        return page
      } finally {
        signal.removeEventListener("abort", abort)
        clearTimeout(timeout)
      }
    },
    networkMode: "always",
    retry: false,
    staleTime: 0,
    gcTime: 0,
  })
}
