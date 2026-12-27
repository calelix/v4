import "./globals.css"
import favicon from "./favicon.svg"
import {
  fontVariableClasses,
} from "./fonts"
import {
  ThemeProvider,
} from "@/components/theme-provider"
import {
  cn,
} from "@/lib/utils"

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
        <ThemeProvider disableTransitionOnChange={false}>{children}</ThemeProvider>
      </body>
    </html>
  )
}
