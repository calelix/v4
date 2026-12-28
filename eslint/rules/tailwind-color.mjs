import { readFileSync } from "node:fs"

import { tailwindRule } from "../utils/tailwind.mjs"

const theme = readFileSync(new URL("../../app/_internal/globals.css", import.meta.url), "utf8")
const colors = new Set([
  "transparent",
  "current",
  "inherit",
  ...Array.from(theme.matchAll(/--color-([\w-]+)\s*:/g), (match) => match[1]),
])

const textStyles =
  /^(?:xs|sm|base|lg|xl|[2-9]xl|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|initial|inherit)$/
const nonColorValues =
  /^(?:\d+(?:\.\d+)?|px|none|solid|dashed|dotted|double|hidden|inside|outside|auto|thin|medium|thick|current|inherit|transparent)$/

function colorValue(utility) {
  const match =
    /^(text|bg|border|outline|ring-offset|ring|decoration|fill|stroke|accent|caret|from|via|to|divide|placeholder|inset-shadow|shadow)-(.*)$/.exec(
      utility
    )
  if (!match) {
    return undefined
  }
  const kind = match[1]
  let value = match[2].split("/")[0]
  if (
    kind === "text" &&
    (textStyles.test(value) ||
      /^(?:\d+xl|shadow(?:-|$)|\(length:|\[(?:length:)?(?:\d|\.\d|calc\(|clamp\(|min\(|max\(|var\())/.test(value))
  ) {
    return undefined
  }
  if (
    kind === "bg" &&
    /^(?:fixed|local|scroll|clip-|origin-|repeat|no-repeat|cover|contain|center|top|bottom|left|right|none|linear-|radial|conic-|blend-)/.test(
      value
    )
  ) {
    return undefined
  }
  if (kind === "border" || kind === "divide") {
    if (/^(?:x|y|s|e|t|r|b|l|collapse|separate|spacing(?:-.*)?|x-reverse|y-reverse)$/.test(value)) {
      return undefined
    }
    value = value.replace(/^(?:x|y|s|e|t|r|b|l)-/, "")
  }
  if (/^(?:offset-|inset|opacity-|size-|position-|image-|length:)/.test(value) || nonColorValues.test(value)) {
    return undefined
  }
  if ((kind === "shadow" || kind === "inset-shadow") && /^(?:2xs|xs|sm|md|lg|xl|2xl|none)$/.test(value)) {
    return undefined
  }
  if (
    value.startsWith("[") &&
    /^\[(?:length:|position:|size:|url\(|image:|linear-gradient\(|radial-gradient\(|conic-gradient\(|calc\(|min\(|max\(|clamp\(|-?\d)/i.test(
      value
    )
  ) {
    return undefined
  }
  return value
}

export default tailwindRule("Use a semantic color token for {{token}}.", ({ utility }) => {
  const value = colorValue(utility)
  return value !== undefined && !colors.has(value)
})
