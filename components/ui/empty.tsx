import { cn } from "cn"
import type { ComponentProps } from "react"

function Empty({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-none border-dashed p-6 text-center text-balance",
        className
      )}
      {...props}
    />
  )
}

function EmptyHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="empty-header" className={cn("flex max-w-sm flex-col items-center gap-2", className)} {...props} />
  )
}

function EmptyTitle({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="empty-title" className={cn("cn-font-heading text-sm font-medium", className)} {...props} />
  )
}

export { Empty, EmptyHeader, EmptyTitle }
