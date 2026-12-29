import type {
  Metadata,
} from "next"
import Link from "next/link"

import {
  ParentLink,
} from "@/components/parent-link"
import {
  Alert,
  AlertTitle,
} from "@/components/ui/alert"
import {
  Empty,
} from "@/components/ui/empty"

import {
  DiaryEntriesFeed,
} from "./_internal/diary-entries-feed"
import type {
  DiaryFeed,
} from "./_internal/feed"
import {
  getDiaryFeed,
} from "./_internal/feed"

export const metadata: Metadata = {
  title: "일기장 | JGPARK",
  description: "그날의 생각을 한 줄씩 기록하고 있습니다.",
}

interface DiaryPageProps {
  searchParams: PageProps<"/diary">["searchParams"]
}

export default async function DiaryPage({
  searchParams,
}: DiaryPageProps) {
  const {
    cursor,
  } = await searchParams
  const feed = Array.isArray(cursor) ? null : await getDiaryFeed(cursor)

  return (
    <div className="min-h-svh px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16 xl:py-22">
      <div className="relative mx-auto w-full max-w-4xl">
        <ParentLink href="/">집으로</ParentLink>
        <main className="grid gap-8 sm:gap-10">
          <header className="grid gap-3">
            <h1 className="font-emphasis">일기장</h1>
            <p>그날의 생각을 한 줄씩 기록하고 있습니다.</p>
          </header>
          <DiaryContent
            key={Array.isArray(cursor) ? undefined : cursor}
            feed={feed}
            isFirstPage={cursor === undefined}
          />
        </main>
      </div>
    </div>
  )
}

interface DiaryContentProps {
  feed: DiaryFeed | null
  isFirstPage: boolean
}

function DiaryContent({
  feed,
  isFirstPage,
}: DiaryContentProps) {
  if (feed === null) {
    return (
      <Alert role="status" className="gap-0 border-0 bg-transparent p-0 text-base">
        <AlertTitle>일기를 불러오지 못했습니다.</AlertTitle>
        <Link href="/diary" prefetch={false} className="inline-flex min-h-11 items-center rounded-sm site-link">
          {isFirstPage ? "다시 시도" : "최근 기록"}
        </Link>
      </Alert>
    )
  }

  if (feed.items.length === 0) {
    return (
      <Empty className="items-start p-0 text-left">
        <p>{isFirstPage ? "아직 기록이 없습니다." : "해당 페이지에 기록이 없습니다."}</p>
        {!isFirstPage && (
          <Link href="/diary" prefetch={false} className="inline-flex min-h-11 items-center rounded-sm site-link">
            최근 기록
          </Link>
        )}
      </Empty>
    )
  }

  return (
    <>
      <DiaryEntriesFeed initialFeed={feed} />
      {!isFirstPage && (
        <Link href="/diary" prefetch={false} className="inline-flex min-h-11 items-center rounded-sm site-link">
          최근 기록
        </Link>
      )}
    </>
  )
}
