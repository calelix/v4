import type {
  ReactNode,
} from "react"

import Link from "next/link"

interface ParentLinkProps {
  href: string
  children: ReactNode
}

export function ParentLink({
  href,
  children,
}: ParentLinkProps) {
  return (
    <div className="mb-2 flex w-fit items-center xl:absolute xl:top-0 xl:right-full xl:mr-12 xl:mb-0">
      <Link
        href={href}
        className="inline-flex min-h-8 items-start rounded-sm font-emphasis text-sm font-semibold whitespace-nowrap site-link pointer-coarse:min-h-11"
      >
        {children}
      </Link>
    </div>
  )
}
