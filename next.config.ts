import {
  resolve,
} from "node:path"

import type {
  NextConfig,
} from "next"

import createMDX from "@next/mdx"

const worker = URL.parse(process.env.MOMENTS_API_URL ?? "")

const distDir = process.env.NEXT_DIST_DIR || ".next"

const nextConfig: NextConfig = {
  distDir,
  ...(process.env.NODE_ENV === "development" && {
    images: {
      localPatterns: [
        {
          pathname: "**",
          search: "",
        },
        {
          pathname: "/api/moments/images/*/*",
        },
      ],
    },
  }),
  ...(process.env.NODE_ENV !== "development" &&
    worker?.protocol === "https:" && {
      images: {
        remotePatterns: [
          {
            protocol: "https",
            hostname: worker.hostname,
            port: worker.port,
            pathname: "/moments/**",
          },
        ],
      },
    }),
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
