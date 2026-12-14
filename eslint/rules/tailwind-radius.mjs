import { tailwindRule } from "../utils/tailwind.mjs"

export default tailwindRule("Use a standard border radius for {{token}}.", ({ utility }) => {
  const match = /^rounded(?:-(?:s|e|t|r|b|l|ss|se|ee|es|tl|tr|br|bl))?(?:-(.+))?$/.exec(utility)
  return Boolean(match && match[1] && !/^(?:none|xs|sm|md|lg|xl|2xl|3xl|4xl|full)$/.test(match[1]))
})
