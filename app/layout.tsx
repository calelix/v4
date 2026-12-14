import { Asta_Sans, Grandiflora_One, Source_Code_Pro } from "next/font/google"

import "./globals.css"
import favicon from "./favicon.svg"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

export const metadata = {
  icons: {
    icon: {
      url: favicon.src,
      type: "image/svg+xml",
    },
  },
}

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

interface RootLayoutProps {
  readonly children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("antialiased", astaSans.variable, grandifloraOne.variable, sourceCodePro.variable, "font-sans")}
    >
      <body>
        <ThemeProvider disableTransitionOnChange={false}>{children}</ThemeProvider>
      </body>
    </html>
  )
}
