import { tailwindRule } from "../utils/tailwind.mjs"

export default tailwindRule(
  "Use a standard font size for {{token}}.",
  ({ utility }) =>
    /^text-(?:xs|sm|base|lg|xl|[2-9]xl)\/\[-?(?:\d|\.\d)/.test(utility) ||
    (/^text-(?:\[(?:length:)?(?:-?(?:\d|\.\d)|calc\(|clamp\(|min\(|max\(|var\().*\]|\(length:.*\)|\d+(?:\.\d+)?(?:px|rem|em)|\d+xl)(?:\/.*)?$/.test(
      utility
    ) &&
      !/^text-[2-9]xl(?:\/.*)?$/.test(utility))
)
