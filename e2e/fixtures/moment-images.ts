import {
  fileURLToPath,
} from "node:url"

import type {
  Page,
} from "@playwright/test"

const photoFixtures = [
  ["https://moments.test/moments/20260103-120000/morning.png?v=morning", "wave.png"],
  ["https://moments.test/moments/20250203-120000/wave.png?v=wave", "wave.png"],
  ["https://moments.test/moments/20250203-120000/sunset.png?v=sunset", "sunset.png"],
  ["https://moments.test/moments/20240102-120000/trail.png?v=trail", "trail.png"],
] as const

export async function routeMomentImages(page: Page) {
  for (const [source, filename] of photoFixtures) {
    const path = fileURLToPath(new URL(`./moment-images/${filename}`, import.meta.url))

    await page.route(
      (url) => url.href === source || (url.pathname === "/_next/image" && url.searchParams.get("url") === source),
      (route) =>
        route.fulfill({
          path,
        })
    )
  }
}
