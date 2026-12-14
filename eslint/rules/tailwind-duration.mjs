import { tailwindRule } from "../utils/tailwind.mjs"

const durations = new Set(["0", "75", "100", "150", "200", "300", "500", "700", "1000", "initial"])

export default tailwindRule(
  "Use a standard transition duration for {{token}}.",
  ({ utility }) => utility.startsWith("duration-") && !durations.has(utility.slice("duration-".length))
)
