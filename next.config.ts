import { resolve } from "node:path"

import type { NextConfig } from "next"
import createMDX from "@next/mdx"

const nextConfig: NextConfig = {
  reactCompiler: true,
  pageExtensions: ["tsx", "ts", "jsx", "js", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
}

export default createMDX({
  options: {
    remarkPlugins: ["remark-frontmatter", "remark-gfm"],
    rehypePlugins: [[resolve("lib/rehype-blog-outline.ts"), resolve("content")]],
  },
})(nextConfig)
