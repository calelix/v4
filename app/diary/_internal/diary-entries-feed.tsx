"use client"

import {
  RiArrowUpLine,
} from "@remixicon/react"

import type {
  DiaryFeed,
} from "@/cloudflare/diary/feed-contract"
import {
  PageBoundary,
} from "@/components/page-boundary"
import {
  Button,
} from "@/components/ui/button"
import {
  useScrollToTop,
} from "@/hooks/use-scroll-to-top"

import {
  useDiaryFeed,
} from "./use-diary-feed"

interface DiaryEntriesFeedProps {
  initialFeed: DiaryFeed
}

export function DiaryEntriesFeed({
  initialFeed,
}: DiaryEntriesFeedProps) {
  const {
    feed,
    loadOlder,
  } = useDiaryFeed(initialFeed)
  const {
    scrollToTop,
  } = useScrollToTop()
  const handleScrollToTop = () => scrollToTop()

  return (
    <div>
      <DiaryEntries items={feed.items} />
      <PageBoundary
        enabled={Boolean(feed.olderCursor)}
        status={feed.status}
        errorMessage="일기를 불러오지 못했습니다."
        onLoad={loadOlder}
      />
      {initialFeed.olderCursor && !feed.olderCursor && (
        <div className="mt-8 flex items-center justify-center gap-1 text-sm text-muted-foreground">
          <p>더 이상 기록이 없습니다.</p>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="맨 위로"
            className="size-11"
            onClick={handleScrollToTop}
          >
            <RiArrowUpLine className="size-4" aria-hidden />
          </Button>
        </div>
      )}
    </div>
  )
}

interface DiaryEntriesProps {
  items: DiaryFeed["items"]
}

function DiaryEntries({
  items,
}: DiaryEntriesProps) {
  const groups = new Map<string, DiaryFeed["items"]>()

  for (const item of items) {
    const year = item.date.slice(0, 4)
    const group = groups.get(year)

    if (group) {
      group.push(item)
    } else {
      groups.set(year, [item])
    }
  }

  return (
    <div className="space-y-16 sm:space-y-18 pointer-fine:hover:[&:has(li:hover)_li:not(:hover)]:opacity-32">
      {Array.from(groups, ([year, group]) => (
        <section key={year} aria-labelledby={`diary-year-${year}`}>
          <h2 id={`diary-year-${year}`} className="mb-3 font-normal! text-muted-foreground!">
            {year}
          </h2>
          <ul>
            {group.map(
              (
                {
                  date,
                  text,
                },
                index
              ) => (
                <li
                  key={`${date}:${index}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-1.75 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[ease] sm:gap-x-4"
                >
                  <span className="text-sm/6 text-balance wrap-anywhere break-keep text-foreground">{text}</span>
                  <time
                    dateTime={date}
                    className="text-end text-xs/4 whitespace-nowrap text-muted-foreground tabular-nums"
                  >
                    {Number(date.slice(5, 7))}월 {Number(date.slice(8, 10))}일
                  </time>
                </li>
              )
            )}
          </ul>
        </section>
      ))}
    </div>
  )
}
