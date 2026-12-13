import { readFile } from "node:fs/promises"
import { join } from "node:path"

import type { ComponentType } from "react"

import { parseBlogPostMetadata } from "./blog-post-metadata"

type Heading = { id: string; title: string }
export type BlogChapter = Heading & { sections: Heading[] }

const postModules = import.meta.glob<{ default: ComponentType; __blogOutline: BlogChapter[] }>([
  "/content/*/*.mdx",
  // Turbopack interprets ? in imported filenames as a query and cannot resolve them.
  "!/content/*/*[?]*.mdx",
])

export const blogCategories = [
  {
    slug: "building",
    name: "제작하기",
    description: "흥미로운 무언가를 만들어 보고 있습니다.",
  },
  {
    slug: "thinking",
    name: "생각하기",
    description: "크고 작은 일을 생각해 보고 있습니다.",
  },
  {
    slug: "reading",
    name: "열람하기",
    description: "궁금한 마음으로 조금씩 읽어 보고 있습니다.",
  },
] as const

type BlogCategoryDefinition = (typeof blogCategories)[number]

export type BlogCategory = Awaited<ReturnType<typeof loadBlogCategory>>

async function loadBlogCategory(category: BlogCategoryDefinition) {
  const prefix = `/content/${category.slug}/`
  const posts = await Promise.all(
    Object.keys(postModules)
      .filter((path) => path.startsWith(prefix))
      .map(async (path) => {
        const filename = path.slice(prefix.length)
        const source = await readFile(join(process.cwd(), "content", category.slug, filename), "utf8")
        const metadata = parseBlogPostMetadata(source, path)
        if (!metadata) {
          return
        }

        return { slug: filename.slice(0, -".mdx".length), ...metadata }
      })
  )

  const published = posts.filter((post) => post !== undefined)
  published.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug))
  return { ...category, posts: published }
}

export async function getBlogCategory(slug: string) {
  const category = blogCategories.find((entry) => entry.slug === slug)
  if (category) {
    return loadBlogCategory(category)
  }
}

export async function getBlogCategories() {
  return Promise.all(blogCategories.map(loadBlogCategory))
}

export async function getBlogPost(category: string, slug: string) {
  return postModules[`/content/${category}/${slug}.mdx`]()
}
