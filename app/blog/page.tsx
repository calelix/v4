import type { Metadata } from "next"
import Link from "next/link"

import { ParentLink } from "@/components/parent-link"
import { formatBlogPublicationDate, selectRecentBlogPosts } from "@/lib/blog-post-list"
import { getBlogCategories } from "@/lib/blog-posts"
import { blogCategoryHref, blogPostHref } from "@/lib/blog-slug"

export const metadata: Metadata = {
  title: "서재 | JGPARK",
  description: "작업과 관심사에 관한 글",
}

export default async function BlogPage() {
  const categories = await getBlogCategories()
  const recentPosts = selectRecentBlogPosts(categories)

  return (
    <div className="min-h-svh px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16 xl:py-22">
      <div className="relative mx-auto w-full max-w-4xl">
        <ParentLink href="/">집으로</ParentLink>
        <main className="grid gap-8 sm:gap-10">
          <header className="grid gap-3">
            <h1 className="font-emphasis">서재</h1>
            <p>작업과 관심사에 관한 글을 작성하고 있습니다.</p>
          </header>
          {recentPosts.length > 0 && (
            <section aria-labelledby="recent-posts" className="grid gap-4">
              <h2 id="recent-posts" className="font-emphasis text-lg font-semibold">
                최근 글
              </h2>
              <ul>
                {recentPosts.map((post) => (
                  <li key={`${post.category.slug}/${post.slug}`} className="border-b border-border">
                    <Link
                      href={blogPostHref(post.category.slug, post.slug)}
                      className="grid min-h-11 min-w-0 gap-1 rounded-sm py-3 text-foreground underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none"
                    >
                      <h3
                        className="font-emphasis text-base font-semibold wrap-anywhere break-keep"
                        style={{ color: "inherit" }}
                      >
                        {post.title}
                      </h3>
                      <span className="text-xs text-muted-foreground">
                        <span className="inline-flex flex-wrap gap-x-3">
                          <span>{post.category.name}</span>
                          <time dateTime={post.publishedAt}>{formatBlogPublicationDate(post.publishedAt)}</time>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="grid gap-8 sm:gap-10">
            {categories.map((category) => (
              <section key={category.slug} aria-labelledby={`category-${category.slug}`} className="grid gap-2.5">
                <div className="grid gap-0.5 wrap-anywhere break-keep">
                  <h2
                    id={`category-${category.slug}`}
                    className="scroll-mt-6 font-emphasis text-lg leading-5.5 font-semibold"
                  >
                    <Link
                      href={blogCategoryHref(category.slug)}
                      className="inline-flex min-h-8 min-w-11 items-start rounded-sm underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none pointer-coarse:min-h-11"
                    >
                      {category.name}
                    </Link>
                  </h2>
                  <p className="text-muted-foreground">{category.description}</p>
                </div>
              </section>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}
