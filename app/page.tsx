import Image from "next/image"
import Link from "next/link"

import { RiArrowRightUpLine } from "@remixicon/react"

import { cn } from "@/lib/utils"

export const metadata = {
  title: "JGPARK",
  description: "JGPARK's personal website.",
}

export default function Page() {
  const contactLinks = (
    <span className="flex flex-wrap items-center gap-x-4 md:grid md:gap-x-0">
      <a
        href="mailto:jgpark7281@gmail.com"
        className="inline-flex min-h-11 min-w-11 items-center rounded-sm font-emphasis text-sm leading-none font-semibold text-foreground underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none md:min-h-8 pointer-coarse:min-h-11"
      >
        Email
      </a>
      <a
        href="https://github.com/calelix"
        rel="noopener"
        target="_blank"
        aria-describedby="github-new-tab"
        className="inline-flex min-h-11 min-w-11 items-center gap-1 rounded-sm font-emphasis text-sm leading-none font-semibold text-foreground underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none md:min-h-8 pointer-coarse:min-h-11"
      >
        GitHub
        <RiArrowRightUpLine aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      </a>
    </span>
  )

  return (
    <main className="min-h-svh px-5 sm:px-8 lg:px-12 xl:px-16">
      <div className="mx-auto w-full max-w-4xl">
        <section
          className={cn(
            "relative grid grid-cols-1 content-start gap-4 py-8 sm:gap-6 sm:py-12 lg:py-16 xl:py-22 max-md:landscape:gap-3 max-md:landscape:py-4",
            "md:gap-x-9 md:gap-y-4 lg:gap-x-12 lg:gap-y-6 xl:gap-x-16"
          )}
        >
          <h1 className="col-span-2 font-emphasis md:col-span-1">박종광﹒JGPARK</h1>
          <div className="col-span-2 grid gap-3 wrap-anywhere break-keep md:col-span-1 md:self-start lg:gap-4">
            <p className="leading-7">
              제가 만드는 서비스가 사용자에게 어떤 가치를 전하는지, 그 가치를 전달하는 과정에서 우리를 불필요하게
              번거롭게 하거나 어렵게 만드는 요소는 무엇인지에 늘 관심이 있습니다. 사용자에게 닿아 실제로 쓰이고 작은
              도움이라도 될 때 비로소 기여했다고 느낍니다.
            </p>
            <p className="leading-7 md:pb-17 md:pointer-coarse:pb-24">
              소설을 읽는 것을 좋아하고 카페에 앉아 공부하며 생각을 정리하는 시간을 즐깁니다. 혼자 깊이 집중하는 순간을
              좋아하면서도, 때로는 대화를 통해 생각이 확장되는 경험을 소중하게&#32;
              <span className="md:relative md:inline-block md:pe-24 md:whitespace-nowrap">
                여깁니다.
                <span
                  role="navigation"
                  aria-label="연락 링크"
                  className="absolute end-0 top-full hidden w-24 items-start gap-2 md:flex"
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-6 -rotate-9 rounded-bl-2xl border-b border-l border-muted-foreground/70"
                  />
                  {contactLinks}
                </span>
              </span>
            </p>
            <span id="github-new-tab" hidden>
              새 탭에서 열림
            </span>
          </div>
          <nav aria-label="연락 링크" className="self-center md:hidden">
            {contactLinks}
          </nav>
          <div
            className={cn(
              "w-20 max-w-full self-center drop-shadow-sm drop-shadow-black/18 sm:w-24 dark:drop-shadow-black/25",
              "md:col-start-2 md:row-span-2 md:row-start-1",
              "md:w-42 lg:w-48 xl:w-50"
            )}
          >
            <Image
              className="h-auto w-full mask-x-from-75% mask-b-from-80% grayscale-25"
              src="/JGPARK.png"
              alt="JGPARK의 프로필 사진"
              width={1254}
              height={1254}
              sizes="(min-width: 80rem) 12.5rem, (min-width: 64rem) 12rem, (min-width: 48rem) 10.5rem, (min-width: 40rem) 6rem, 5rem"
              loading="eager"
              fetchPriority="high"
            />
          </div>
        </section>
        <nav
          aria-label="사이트 메뉴"
          className="flex max-w-xl flex-wrap gap-x-8 gap-y-5 pb-8 sm:pb-12 lg:pb-16 xl:pb-22"
        >
          <div className="min-w-0 grow basis-39 wrap-anywhere break-keep">
            <h2 className="scroll-mt-6 font-emphasis text-lg font-semibold">
              <Link
                href="/blog"
                className="inline-flex min-h-8 min-w-11 items-center rounded-sm underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none pointer-coarse:min-h-11"
              >
                서재
              </Link>
            </h2>
            <p className="mt-1">작업과 관심사에 관한 글을 작성하고 있습니다.</p>
          </div>
          <div className="min-w-0 grow basis-39 wrap-anywhere break-keep">
            <h2 className="scroll-mt-6 font-emphasis text-lg font-semibold">
              <Link
                href="/moments"
                className="inline-flex min-h-8 min-w-11 items-center rounded-sm underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none pointer-coarse:min-h-11"
              >
                사진첩
              </Link>
            </h2>
            <p className="mt-1">일상에서의 사진을 게시하고 있습니다.</p>
          </div>
        </nav>
      </div>
    </main>
  )
}
