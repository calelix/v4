import { resolve } from "node:path"

import type { NextConfig } from "next"
import createMDX from "@next/mdx"

const distDir = process.env.NEXT_DIST_DIR || ".next"

const nextConfig: NextConfig = {
  distDir,
  typescript: {
    tsconfigPath: distDir === ".next-e2e" ? "tsconfig.build.json" : "tsconfig.json",
  },
  compiler: {
    defineServer: {
      "process.env.E2E_FIXTURES": distDir === ".next-e2e" && process.env.E2E_FIXTURES === "1" ? "1" : "0",
    },
  },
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
