import { tailwindRule } from "../utils/tailwind.mjs"

const breakpoints = new Set(["sm", "md", "lg", "xl", "2xl"])

export default tailwindRule("Use a standard responsive breakpoint for {{token}}.", ({ variants }) =>
  variants.some((variant) => {
    const range = /^(?:min|max)-(.+)$/.exec(variant)
    if (range) {
      return !breakpoints.has(range[1])
    }
    const media = variant.replaceAll("_", " ")
    return /^\[@media.*(?:min-width|max-width|width\s*[<>=]|[<>=]\s*width)/i.test(media)
  })
)
