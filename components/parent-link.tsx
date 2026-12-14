import type { ReactNode } from "react"

import Link from "next/link"

interface ParentLinkProps {
  href: string
  children: ReactNode
}

export function ParentLink({ href, children }: ParentLinkProps) {
  return (
    <div className="mb-2 flex w-fit items-center xl:absolute xl:top-0 xl:right-full xl:mr-12 xl:mb-0">
      <Link
        href={href}
        className="inline-flex min-h-8 items-start rounded-sm font-emphasis text-sm font-semibold whitespace-nowrap text-foreground underline decoration-foreground/25 decoration-1 underline-offset-[2.5px] transition-[text-decoration-color] duration-[240ms] hover:decoration-foreground/60 focus-visible:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none pointer-coarse:min-h-11"
      >
        {children}
      </Link>
    </div>
  )
}
