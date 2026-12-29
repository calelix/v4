import {
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"

import {
  type Query,
  useQueryClient,
} from "@tanstack/react-query"

import {
  feedPageQuery,
  feedQueryScope,
  matchesFeedPage,
} from "./feed/feed-page-query"
import {
  feedQueries,
} from "./navigation/moments-navigation"
import type {
  FeedPage,
  FeedSnapshot,
  MomentView,
  RequestState,
} from "./photos"

export type Direction = "newer" | "older"

interface ReplacementRequest {
  kind: "switch" | "history" | "latest"
  view: MomentView
  params: URLSearchParams
  commit: (page: FeedPage) => void
}

interface FeedActivity {
  loading: boolean
  failure?: ReplacementRequest
  pageLoads: Partial<Record<Direction, RequestState>>
}

type Pagination = Partial<Record<Direction, Promise<FeedPage | null>>>

interface FeedOperation {
  pagination?: Pagination
}

const idleActivity: FeedActivity = {
  loading: false,
  pageLoads: {},
}

export function useFeedRequests(
  feedRef: RefObject<FeedSnapshot>,
  cancelScrollToTop: () => void,
  mergePage: (page: FeedPage, direction: Direction) => boolean
) {
  const client = useQueryClient()
  const scope = useId()
  const [activity, setActivity] = useState(idleActivity)
  const operation = useRef<FeedOperation>({
    pagination: {},
  })

  const beginOperation = useCallback(
    (next: FeedOperation, keep?: (query: Query) => boolean) => {
      operation.current = next
      client
        .cancelQueries({
          queryKey: feedQueryScope(scope),
          predicate: (query) => !keep?.(query),
        })
        .catch(console.error)

      return next
    },
    [client, scope]
  )

  useEffect(() => {
    return () => {
      beginOperation({
        pagination: {},
      })
    }
  }, [beginOperation])

  const prefetchView = useCallback(
    (view: MomentView, params: URLSearchParams) => {
      client.query(feedPageQuery(scope, view, params, true)).catch(() => undefined)
    },
    [client, scope]
  )

  const replaceFeed = async (request: ReplacementRequest) => {
    cancelScrollToTop()

    const allowCachedPage = request.kind === "switch"
    const replacement = beginOperation(
      {},
      allowCachedPage ? matchesFeedPage(scope, request.view, request.params) : undefined
    )
    const hasPage = Boolean(feedRef.current.page)
    setActivity((current) => ({
      loading: true,
      failure: hasPage && current.failure?.kind === "switch" ? current.failure : undefined,
      pageLoads: {
        newer: current.pageLoads.newer === "error" ? "error" : undefined,
        older: current.pageLoads.older === "error" ? "error" : undefined,
      },
    }))

    let applied = false

    try {
      for (const params of feedQueries(request.view, request.params)) {
        const query = feedPageQuery(scope, request.view, params, allowCachedPage)
        const page = await client.query(query).catch(() => undefined)

        if (operation.current !== replacement || page === undefined) {
          break
        }

        if (page) {
          request.commit(page)
          applied = true
          break
        }
      }
    } catch (error) {
      if (operation.current === replacement) {
        console.error(error)
      }
    } finally {
      if (operation.current === replacement) {
        operation.current = {
          pagination: {},
        }
        setActivity((current) =>
          applied
            ? idleActivity
            : {
                ...current,
                loading: false,
                failure: request,
              }
        )
      }
    }
  }

  const setPageLoad = useCallback((direction: Direction, status?: RequestState) => {
    setActivity((current) => ({
      ...current,
      pageLoads: {
        ...current.pageLoads,
        [direction]: status,
      },
    }))
  }, [])

  const loadMore = useCallback(
    (direction: Direction): Promise<FeedPage | null> => {
      const current = operation.current
      const {
        pagination,
      } = current
      const {
        page,
        view,
      } = feedRef.current
      const cursor = direction === "newer" ? page?.newerCursor : page?.olderCursor

      if (!cursor || !pagination) {
        return Promise.resolve(null)
      }

      if (pagination[direction]) {
        return pagination[direction]
      }

      setPageLoad(direction, "loading")
      const params = new URLSearchParams({
        cursor,
      })
      const application = client
        .query(feedPageQuery(scope, view, params))
        .catch(() => null)
        .then((added) => {
          if (operation.current !== current || !added) {
            return null
          }

          return mergePage(added, direction) ? added : null
        })
        .catch((error) => {
          if (operation.current === current) {
            console.error(error)
          }

          return null
        })
        .then((added) => {
          if (operation.current === current) {
            delete pagination[direction]
            setPageLoad(direction, added ? undefined : "error")
          }

          return added
        })

      pagination[direction] = application

      return application
    },
    [client, feedRef, mergePage, scope, setPageLoad]
  )

  const restoreCurrentPage = () => {
    beginOperation({
      pagination: {},
    })
    setActivity((current) => ({
      ...idleActivity,
      failure: current.failure?.kind === "history" ? undefined : current.failure,
    }))
  }

  const cancelReplacement = () => {
    if (operation.current.pagination) {
      return false
    }

    beginOperation({
      pagination: {},
    })
    setActivity((current) => ({
      ...current,
      loading: false,
    }))

    return true
  }

  const dismissFailure = () =>
    setActivity((current) => ({
      ...current,
      loading: false,
      failure: undefined,
    }))

  return {
    ...activity,
    prefetchView,
    replaceFeed,
    loadMore,
    restoreCurrentPage,
    cancelReplacement,
    dismissFailure,
  }
}
