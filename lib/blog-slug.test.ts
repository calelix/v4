import {
  describe,
  expect,
  it,
} from "vitest"

import {
  blogCategoryHref,
  blogPostHref,
  blogSlugPath,
  matchesBlogSlug,
} from "./blog-slug"

describe("blogSlugPath", () => {
  it.each(["example", "글 1", "v1.0", "a~b"])("preserves %j", (slug) => {
    expect(blogSlugPath(slug)).toBe(slug)
  })

  it.each([
    ["", "~"],
    [".", "~Lg"],
    ["..", "~Li4"],
    ["~Lg", "~fkxn"],
    ["a#b", "~YSNi"],
    ["a?b", "~YT9i"],
    ["a??", "~YT8_"],
    ["a%b", "~YSVi"],
    ["a\\b", "~YVxi"],
    ["글?", "~6riAPw"],
  ])("escapes %j as a prefixed base64url segment", (slug, segment) => {
    expect(blogSlugPath(slug)).toBe(segment)
  })
})

describe("blogCategoryHref", () => {
  it("returns the category page path", () => {
    expect(blogCategoryHref("building")).toBe("/blog/building")
  })
})

describe("blogPostHref", () => {
  it.each([
    ["example", "/blog/reading/example"],
    ["글 1", "/blog/reading/%EA%B8%80%201"],
    ["a/b", "/blog/reading/a%2Fb"],
    ["a#b", "/blog/reading/~YSNi"],
  ])("keeps %j in a single URL segment", (slug, href) => {
    expect(blogPostHref("reading", slug)).toBe(href)
  })
})

describe("matchesBlogSlug", () => {
  it.each([
    ["글 1", "글 1"],
    ["글 1", "%EA%B8%80%201"],
    ["a#b", "~YSNi"],
  ])("accepts %j at %j", (slug, segment) => {
    expect(matchesBlogSlug(slug, segment)).toBe(true)
  })

  it.each([
    ["example", "other"],
    ["a#b", "a#b"],
    ["a#b", "a%23b"],
    ["~Lg", "~Lg"],
  ])("rejects %j at %j", (slug, segment) => {
    expect(matchesBlogSlug(slug, segment)).toBe(false)
  })
})
