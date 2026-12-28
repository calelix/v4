import "./_internal/globals.css"
import {
  ThemeProvider,
} from "@/components/theme-provider"
import {
  cn,
} from "@/lib/utils"

import {
  QueryProvider,
} from "./_internal/query-provider"
import favicon from "./favicon.svg"
import {
  fontVariableClasses,
} from "./_internal/fonts"

export const metadata = {
  icons: {
    icon: {
      url: favicon.src,
      type: "image/svg+xml",
    },
  },
}

interface RootLayoutProps {
  readonly children: React.ReactNode
}

export default function RootLayout({
  children,
}: RootLayoutProps) {
  return (
    <html lang="ko" suppressHydrationWarning className={cn("antialiased", fontVariableClasses, "font-sans")}>
      <body>
        <ThemeProvider disableTransitionOnChange={false}>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
