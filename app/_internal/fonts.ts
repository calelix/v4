import {
  Asta_Sans,
  Grandiflora_One,
  Source_Code_Pro,
} from "next/font/google"

const astaSans = Asta_Sans({
  subsets: ["latin"],
  variable: "--font-asta-sans",
  fallback: ["sans-serif"],
  adjustFontFallback: false,
})

const grandifloraOne = Grandiflora_One({
  weight: "400",
  variable: "--font-grandiflora-one",
  preload: false,
  fallback: [],
  adjustFontFallback: false,
})

const sourceCodePro = Source_Code_Pro({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-source-code-pro",
  preload: false,
  fallback: [],
  adjustFontFallback: false,
})

export const fontVariableClasses = [astaSans.variable, grandifloraOne.variable, sourceCodePro.variable]
