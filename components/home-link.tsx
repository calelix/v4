import type { ComponentProps } from "react"

import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface HomeLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {}

export function HomeLink({ children = "집으로", className, ...props }: HomeLinkProps) {
  return (
    <Link
      {...props}
      href="/"
      className={cn(
        buttonVariants({ variant: "secondary", size: "lg" }),
        "rounded-md font-emphasis text-sm font-semibold dark:bg-primary dark:text-primary-foreground dark:hover:bg-accent-foreground",
        "dark:transition-colors dark:duration-150 dark:focus-visible:outline-offset-2 dark:motion-reduce:transition-none",
        className
      )}
    >
      {children}
    </Link>
  )
}
