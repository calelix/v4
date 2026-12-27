import type {
  ComponentProps,
} from "react"

import Link from "next/link"

import {
  cn,
} from "@/lib/utils"

interface HomeLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {}

export function HomeLink({
  children = "집으로",
  className,
  ...props
}: HomeLinkProps) {
  return (
    <Link
      {...props}
      href="/"
      className={cn(
        "inline-flex min-h-8 items-start rounded-sm font-emphasis text-sm font-semibold whitespace-nowrap site-link pointer-coarse:min-h-11",
        className
      )}
    >
      {children}
    </Link>
  )
}
