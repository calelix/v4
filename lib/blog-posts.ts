import type {
  ComponentType,
} from "react"

import {
  postModules,
  readPostSource,
} from "@/lib/blog-content"

import {
  parseBlogPostMetadata,
} from "./blog-post-metadata"

type Heading = {
  id: string
  title: string
}
export type BlogChapter = Heading & {
  sections: Heading[]
}
export type BlogPostModule = {
  default: ComponentType
  __blogOutline: BlogChapter[]
}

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
  return postModules[`./${category}/${slug}.mdx`]()
}

async function loadBlogCategory(category: BlogCategoryDefinition) {
  const prefix = `./${category.slug}/`
  const posts = await Promise.all(
    Object.keys(postModules)
      .filter((path) => path.startsWith(prefix))
      .map(async (path) => {
        const filename = path.slice(prefix.length)
        const source = await readPostSource(category.slug, filename)
        const metadata = parseBlogPostMetadata(source, path)

        if (!metadata) {
          return
        }

        return {
          slug: filename.slice(0, -".mdx".length),
          ...metadata,
        }
      })
  )

  const published = posts.filter((post) => post !== undefined)
  published.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug))

  return {
    ...category,
    posts: published,
  }
}
