export function blogSlugPath(slug: string) {
  if (
    slug &&
    slug !== "." &&
    slug !== ".." &&
    !slug.startsWith("~") &&
    !/[#?%\\]/.test(slug)
  ) {
    return slug
  }

  return `~${Buffer.from(slug).toString("base64url")}`
}

export function blogCategoryHref(category: string) {
  return `/blog/${category}`
}

export function blogPostHref(category: string, slug: string) {
  return `${blogCategoryHref(category)}/${encodeURIComponent(blogSlugPath(slug))}`
}

export function matchesBlogSlug(slug: string, routeSegment: string) {
  const segment = blogSlugPath(slug)

  return segment === routeSegment || encodeURIComponent(segment) === routeSegment
}
