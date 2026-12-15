import type { ComponentProps } from "react"

import Link from "next/link"

import { cn } from "@/lib/utils"

interface HomeLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {}

export function HomeLink({ children = "집으로", className, ...props }: HomeLinkProps) {
  return (
    <Link
      {...props}
      href="/"
      className={cn(
        "inline-flex min-h-8 items-start rounded-sm font-emphasis text-sm font-semibold whitespace-nowrap text-foreground underline decoration-foreground/25 decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none pointer-coarse:min-h-11",
        className
      )}
    >
      {children}
    </Link>
  )
}
