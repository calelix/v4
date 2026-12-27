import type {
  Metadata,
} from "next"

import {
  HomeLink,
} from "@/components/home-link"

export const metadata: Metadata = {
  title: "404 | JGPARK",
}

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16 xl:py-22">
      <div className="grid w-full max-w-4xl justify-items-center gap-4 text-center break-keep">
        <h1 className="font-emphasis">404</h1>
        <p className="font-emphasis text-base leading-7 font-semibold">페이지를 찾을 수 없습니다.</p>
        <svg aria-hidden="true" className="h-14 w-16 text-foreground/40" viewBox="0 0 64 56" fill="none">
          <path d="M32 1C32 12 13 12 13 25S32 38 32 50" stroke="currentColor" strokeDasharray="3 3" />
          <path d="M28 49L32 56L36 49Z" fill="currentColor" />
        </svg>
        <HomeLink aria-label="잠시 쉬어가기, 홈으로">잠시 쉬어가기</HomeLink>
      </div>
    </main>
  )
}
