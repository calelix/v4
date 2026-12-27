"use client"

import {
  type FocusEvent,
  useMemo,
} from "react"

import {
  AnchorProvider,
  useActiveAnchor,
} from "fumadocs-core/toc"

import type {
  BlogChapter,
} from "@/lib/blog-posts"

const tableOfContentsLabel = "On This Page"

interface PostTableOfContentsProps {
  articleId: string
  chapters: BlogChapter[]
}

export function PostTableOfContents({
  chapters,
}: PostTableOfContentsProps) {
  const toc = useMemo(() => createTableOfContents(chapters), [chapters])

  if (!chapters.length) {
    return null
  }

  return (
    <AnchorProvider toc={toc} single>
      <div className="pointer-events-none absolute inset-y-0 left-full ml-16 hidden w-48 2xl:[@media(hover:hover)_and_(pointer:fine)]:block">
        <nav
          aria-label={tableOfContentsLabel}
          className="pointer-events-auto sticky top-8 flex max-h-[calc(100svh-4rem)] flex-col"
        >
          <p className="shrink-0 border-b border-border pb-2 font-emphasis text-sm leading-normal font-semibold text-foreground">
            {tableOfContentsLabel}
          </p>
          <TableOfContentsList chapters={chapters} />
        </nav>
      </div>
    </AnchorProvider>
  )
}

interface TableOfContentsListProps {
  chapters: BlogChapter[]
}

function TableOfContentsList({
  chapters,
}: TableOfContentsListProps) {
  const activeId = useActiveAnchor()

  const handleListBlur = (event: FocusEvent<HTMLOListElement>) => {
    const focusRemainsInList = event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)

    if (focusRemainsInList) {
      return
    }
    revealActiveSection(event.currentTarget.querySelector('a[aria-current="location"]'), true)
  }

  return (
    <ol data-toc-list className="min-h-0 overflow-y-auto pt-3" onBlur={handleListBlur}>
      {chapters.map((chapter) => (
        <li key={chapter.id} className="not-first:mt-2">
          <TableOfContentsLink heading={chapter} activeId={activeId} />
          {chapter.sections.length > 0 && (
            <ol className="pl-4">
              {chapter.sections.map((section) => (
                <li key={section.id}>
                  <TableOfContentsLink heading={section} activeId={activeId} />
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  )
}

interface TableOfContentsLinkProps {
  heading: Pick<BlogChapter, "id" | "title">
  activeId: string | undefined
}

function TableOfContentsLink({
  heading,
  activeId,
}: TableOfContentsLinkProps) {
  const active = activeId === heading.id

  return (
    <a
      ref={active ? revealActiveSection : undefined}
      className="block min-h-6 rounded-sm py-0.5 pr-1 text-xs leading-relaxed wrap-anywhere text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground aria-[current=location]:underline aria-[current=location]:decoration-1 aria-[current=location]:underline-offset-4"
      href={`#${encodeURIComponent(heading.id)}`}
      aria-current={active ? "location" : undefined}
    >
      {heading.title}
    </a>
  )
}

function createTableOfContents(chapters: BlogChapter[]) {
  return chapters.flatMap((chapter) => [
    {
      title: chapter.title,
      url: `#${chapter.id}`,
      depth: 2,
    },
    ...chapter.sections.map((section) => ({
      title: section.title,
      url: `#${section.id}`,
      depth: 3,
    })),
  ])
}

function revealActiveSection(active: HTMLAnchorElement | null, focusLeaving = false) {
  const list = active?.closest<HTMLOListElement>("[data-toc-list]")

  if (!active || !list) {
    return
  }

  const focusedElement = document.activeElement
  const focusIsElsewhereInList = list.contains(focusedElement) && focusedElement !== active

  if (!focusLeaving && focusIsElsewhereInList) {
    return
  }

  const viewport = list.getBoundingClientRect()
  const item = active.getBoundingClientRect()

  if (item.top < viewport.top) {
    list.scrollTop += item.top - viewport.top
  } else if (item.bottom > viewport.bottom) {
    list.scrollTop += item.bottom - viewport.bottom
  }
}
