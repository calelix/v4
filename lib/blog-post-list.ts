import type {
  BlogCategory,
} from "./blog-posts"

const publicationDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "UTC",
})

export function formatBlogPublicationDate(publishedAt: string) {
  return publicationDate.format(new Date(publishedAt))
}

export function selectRecentBlogPosts(categories: readonly BlogCategory[]) {
  return categories
    .flatMap((category) =>
      category.posts.flatMap((post) =>
        post.showOnHome
          ? [
              {
                ...post,
                category,
              },
            ]
          : []
      )
    )
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3)
}
