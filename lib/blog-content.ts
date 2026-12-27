import {
  readFile,
} from "node:fs/promises"
import {
  join,
} from "node:path"

import type {
  BlogPostModule,
} from "./blog-posts"

// Turbopack interprets ? in imported filenames as a query and cannot resolve them.
export const postModules =
  process.env.E2E_FIXTURES === "1"
    ? import.meta.glob<BlogPostModule>(["*/*.mdx", "!*/*[?]*.mdx"], {
        base: "../e2e/fixtures/content",
      })
    : import.meta.glob<BlogPostModule>(["*/*.mdx", "!*/*[?]*.mdx"], {
        base: "../content",
      })

export function readPostSource(category: string, filename: string) {
  const path =
    process.env.E2E_FIXTURES === "1"
      ? join(process.cwd(), "e2e/fixtures/content", category, filename)
      : join(process.cwd(), "content", category, filename)

  return readFile(path, "utf8")
}
