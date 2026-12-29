import "server-only"

import type {
  DiaryFeed,
} from "@/cloudflare/diary/feed-contract"
import {
  isDiaryFeed,
} from "@/cloudflare/diary/feed-contract"

export type { DiaryFeed } from "@/cloudflare/diary/feed-contract"

export async function getDiaryFeed(cursor?: string): Promise<DiaryFeed | null> {
  const origin = URL.parse(process.env.DIARY_API_URL ?? "")
  const isSafeOrigin =
    origin &&
    origin.protocol === "https:" &&
    !origin.username &&
    !origin.password &&
    origin.pathname === "/" &&
    !origin.search &&
    !origin.hash

  if (!isSafeOrigin) {
    return unavailable("Invalid API origin.")
  }

  const url = new URL("/api/diary/entries", origin)

  if (cursor !== undefined) {
    url.searchParams.set("cursor", cursor)
  }

  const token = process.env.NODE_ENV === "development" ? process.env.DIARY_API_TOKEN?.trim() : undefined
  let response: Response

  try {
    response = await fetch(url, {
      method: "GET",
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return unavailable("Network request failed.")
  }

  if (response.status === 400) {
    return unavailable("Invalid cursor.")
  }
  if (response.status === 401 || response.status === 403) {
    return unavailable("Authorization failed.")
  }
  if (!response.ok) {
    return unavailable(`HTTP status ${response.status}.`)
  }

  let data: unknown

  try {
    data = await response.json()
  } catch (error) {
    return unavailable(error instanceof SyntaxError ? "Invalid JSON." : "Network response failed.")
  }

  if (!isDiaryFeed(data)) {
    return unavailable("Invalid feed data.")
  }

  return data
}

function unavailable(reason: string): null {
  console.warn("Diary feed unavailable.", reason)

  return null
}
