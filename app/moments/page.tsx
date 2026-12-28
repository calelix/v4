import {
  ParentLink,
} from "@/components/parent-link"

import {
  MomentsFeed,
} from "./_internal/moments-feed"
import {
  resolveInitialFeed,
} from "./_internal/server/initial-feed"

export const metadata = {
  title: "사진첩 | JGPARK",
}

interface MomentsPageProps {
  searchParams: PageProps<"/moments">["searchParams"]
}

export default async function MomentsPage({
  searchParams,
}: MomentsPageProps) {
  const initialFeed = await resolveInitialFeed(await searchParams)

  return (
    <div className="min-h-svh px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16 xl:py-22">
      <div className="relative mx-auto max-w-4xl">
        <ParentLink href="/">집으로</ParentLink>
        <main>
          <MomentsFeed {...initialFeed} />
        </main>
      </div>
    </div>
  )
}
