import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ParentLink } from "@/components/parent-link"
import { formatBlogPublicationDate } from "@/lib/blog-post-list"
import { blogCategories, getBlogCategory } from "@/lib/blog-posts"
import { blogPostHref } from "@/lib/blog-slug"
import { cn } from "@/lib/utils"

export function generateStaticParams() {
  return blogCategories.map(({ slug }) => ({ category: slug }))
}

export async function generateMetadata({ params }: BlogCategoryPageProps): Promise<Metadata> {
  const { category } = await params
  const entry = blogCategories.find(({ slug }) => slug === category)

  return entry ? { title: `${entry.name} | JGPARK`, description: entry.description } : {}
}

interface BlogCategoryPageProps {
  params: Promise<{ category: string }>
}

export default async function BlogCategoryPage({ params }: BlogCategoryPageProps) {
  const { category } = await params
  const entry = await getBlogCategory(category)

  if (!entry) {
    notFound()
  }

  return (
    <div className="min-h-svh px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16 xl:py-22">
      <div className="relative mx-auto w-full max-w-4xl">
        <ParentLink href="/blog">서재로</ParentLink>
        <main className="grid gap-8 sm:gap-10">
          <header className="grid gap-3">
            <h1 className="font-emphasis">{entry.name}</h1>
            <p className="leading-relaxed text-muted-foreground">{entry.description}</p>
          </header>
          {entry.posts.length === 0 ? (
            <p className="text-sm wrap-anywhere break-keep text-muted-foreground">아직 공개된 글이 없습니다.</p>
          ) : (
            <ol
              role="list"
              className="grid list-none grid-cols-[minmax(2ch,max-content)_minmax(0,1fr)] gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5"
            >
              {entry.posts.map((post, index) => {
                const id = `post-${encodeURIComponent(post.slug)}`
                return (
                  <li key={post.slug} className="col-span-2 grid min-w-0 grid-cols-subgrid items-baseline gap-y-1">
                    <span aria-hidden="true" className="text-right text-xs text-muted-foreground tabular-nums">
                      {index + 1}
                    </span>
                    <Link
                      href={blogPostHref(entry.slug, post.slug)}
                      aria-describedby={post.description ? `${id}-description ${id}-date` : `${id}-date`}
                      className={cn(
                        "col-start-2 inline-flex w-fit max-w-full min-w-11 items-end rounded-sm font-emphasis text-base font-semibold wrap-anywhere break-keep text-foreground underline decoration-foreground/25 decoration-1 underline-offset-[2.5px] transition-[text-decoration-color] duration-[240ms] hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none",
                        index === 0
                          ? "relative before:absolute before:inset-x-0 before:bottom-0 before:h-full before:min-h-8 pointer-coarse:before:min-h-11"
                          : "min-h-8 pointer-coarse:min-h-11"
                      )}
                    >
                      <span className="min-w-0">{post.title}</span>
                    </Link>
                    {post.description && (
                      <p
                        id={`${id}-description`}
                        className="col-start-2 min-w-0 truncate text-sm text-muted-foreground"
                      >
                        {post.description}
                      </p>
                    )}
                    <time
                      id={`${id}-date`}
                      dateTime={post.publishedAt}
                      className="col-start-2 text-xs whitespace-nowrap text-muted-foreground"
                    >
                      {formatBlogPublicationDate(post.publishedAt)}
                    </time>
                  </li>
                )
              })}
            </ol>
          )}
        </main>
      </div>
    </div>
  )
}
