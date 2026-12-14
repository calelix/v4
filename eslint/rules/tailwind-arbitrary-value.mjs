import { tailwindRule } from "../utils/tailwind.mjs"

export default tailwindRule("Use a standard utility value for {{token}}.", ({ utility }) => {
  if (
    /^\[(?:(?:background|border(?:-[\w-]+)?|outline|text-decoration|caret|accent|column-rule|fill|stroke)-color|color|fill|stroke|font-size|transition-duration|animation-duration|border(?:-[\w-]+)?-radius):/i.test(
      utility
    )
  ) {
    return true
  }
  if (/^(?:duration|rounded(?:-[a-z]+)?|text)-/.test(utility)) {
    return false
  }
  const match = /-\[([^\]]+)\]/.exec(utility)
  if (!match) {
    return false
  }
  return /^-?(?:\d*\.)?\d+(?:px|r?em|%|[sd]vh|vw|svw|lvw|dvw|ch|ex|lh|rlh)?$/i.test(match[1])
})
