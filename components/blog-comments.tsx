"use client"

import Giscus from "@giscus/react"
import {
  useTheme,
} from "next-themes"

export function BlogComments() {
  const {
    resolvedTheme,
  } = useTheme()

  return (
    <section aria-label="댓글" className="mt-12">
      <Giscus
        repo="calelix/v4"
        repoId="R_kgDOWIwBrQ"
        category="Blog Comments"
        categoryId="DIC_kwDOWIwBrc4DNifi"
        mapping="pathname"
        strict="1"
        reactionsEnabled="1"
        inputPosition="top"
        theme={resolvedTheme === "dark" ? "noborder_gray" : "noborder_light"}
        lang="ko"
        loading="lazy"
      />
    </section>
  )
}
