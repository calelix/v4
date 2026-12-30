"use client"

import {
  RiArrowUpLine,
} from "@remixicon/react"

import {
  PageBoundary,
} from "@/components/page-boundary"
import {
  RequestError,
} from "@/components/request-status"
import {
  Button,
} from "@/components/ui/button"
import {
  Empty,
} from "@/components/ui/empty"

import {
  Album,
} from "./feed/album"
import {
  FeedYears,
} from "./feed/feed-years"
import {
  feedErrorMessage,
} from "./feed/feed-error-message"
import {
  useMomentsFeed,
} from "./feed/use-moments-feed"
import type {
  Selection,
} from "./navigation/moments-navigation"
import {
  PhotoViewer,
} from "./viewer/photo-viewer"
import type {
  FeedPage,
  MomentView,
} from "./photos"

export interface MomentsFeedProps {
  initialView: MomentView
  initialPage: FeedPage | null
  initialSelection?: Selection
  normalizeGridFallback: boolean
  needsSettings: boolean
}

export function MomentsFeed(props: MomentsFeedProps) {
  const {
    needsSettings,
  } = props
  const {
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
  } = useMomentsFeed(props)

  const {
    page,
    view,
  } = feed
  const isGrid = view === "grid"
  const shouldShowFeedError = !needsSettings && (Boolean(failure) || (!page && !loading))
  const isFeedEmpty = page?.items.length === 0
  const shouldShowFeedEnd =
    Boolean(page?.items.length) &&
    !page?.olderCursor &&
    feed.startedWithPagination

  return (
    <div ref={list}>
      <div ref={header} className="sticky top-2 z-20">
        <Album view={view} onViewChange={switchView} disabled={needsSettings} />
      </div>
      <span role="status" className="sr-only">
        {loading ? "불러오는 중" : ""}
      </span>
      {needsSettings && (
        <p role="status" className="py-12 text-center text-muted-foreground">
          사진첩을 확인하려면 .env.local에 MOMENTS_API_URL과 MOMENTS_API_TOKEN을 설정해 주세요.
        </p>
      )}
      {shouldShowFeedError && (
        <div className="py-12">
          <RequestError disabled={loading} onRetry={retryFeed} errorMessage={feedErrorMessage(failure?.view ?? view)} />
        </div>
      )}
      {isFeedEmpty && (
        <Empty className="block px-0 py-12 text-wrap text-muted-foreground">
          <p>{isGrid ? "아직 사진이 없습니다." : "아직 기록이 없습니다."}</p>
        </Empty>
      )}
      <PageBoundary
        enabled={Boolean(page?.newerCursor) && !viewer.selection}
        paused={loading}
        errorMessage={feedErrorMessage(view)}
        status={pageLoads.newer}
        onLoad={loadNewer}
      />
      <FeedYears
        page={page}
        view={view}
        ref={yearGroups}
        onOpen={viewer.open}
        registerPhotoButton={viewer.registerPhotoButton}
      />
      <PageBoundary
        enabled={Boolean(page?.olderCursor) && !viewer.selection}
        paused={loading}
        errorMessage={feedErrorMessage(view)}
        status={pageLoads.older}
        onLoad={loadOlder}
      />
      {shouldShowFeedEnd && (
        <div className="mt-8 flex items-center justify-center gap-1 text-sm text-muted-foreground">
          <p>{isGrid ? "더 이상 사진이 없습니다." : "더 이상 기록이 없습니다."}</p>
          <Button variant="ghost" size="icon" type="button" aria-label="맨 위로" className="size-11" onClick={goToTop}>
            <RiArrowUpLine className="size-4" aria-hidden />
          </Button>
        </div>
      )}
      <PhotoViewer
        photo={viewer.photo}
        navigation={viewer.navigation}
        finalFocus={viewer.finalFocus}
        onPrevious={viewer.onPrevious}
        onNext={viewer.onNext}
        onClose={viewer.close}
        status={viewer.status}
        onRetry={viewer.retry}
      />
    </div>
  )
}
