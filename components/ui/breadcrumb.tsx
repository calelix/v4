import type { ComponentProps } from "react"

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { RiArrowRightSLine } from "@remixicon/react"
import { cn } from "cn"

interface BreadcrumbProps extends ComponentProps<"nav"> {}

function Breadcrumb({ className, ...props }: BreadcrumbProps) {
  return (
    <nav aria-label="breadcrumb" data-slot="breadcrumb" className={cn(className)} {...props} />
  )
}

interface BreadcrumbListProps extends ComponentProps<"ol"> {}

function BreadcrumbList({ className, ...props }: BreadcrumbListProps) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn("flex flex-wrap items-center gap-1.5 text-xs wrap-break-word text-muted-foreground", className)}
      {...props}
    />
  )
}

interface BreadcrumbItemProps extends ComponentProps<"li"> {}

function BreadcrumbItem({ className, ...props }: BreadcrumbItemProps) {
  return (
    <li data-slot="breadcrumb-item" className={cn("inline-flex items-center gap-1", className)} {...props} />
  )
}

interface BreadcrumbLinkProps extends useRender.ComponentProps<"a"> {}

function BreadcrumbLink({ className, render, ...props }: BreadcrumbLinkProps) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">({ className: cn("transition-colors hover:text-foreground", className) }, props),
    render,
    state: { slot: "breadcrumb-link" },
  })
}

interface BreadcrumbPageProps extends ComponentProps<"span"> {}

function BreadcrumbPage({ className, ...props }: BreadcrumbPageProps) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn("font-normal text-foreground", className)}
      {...props}
    />
  )
}

interface BreadcrumbSeparatorProps extends ComponentProps<"li"> {}

function BreadcrumbSeparator({ children, className, ...props }: BreadcrumbSeparatorProps) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("[&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? <RiArrowRightSLine />}
    </li>
  )
}

export { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator }
