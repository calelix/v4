"use client"

import { useEffect, useRef, useState, type RefObject } from "react"

import type { BlogChapter } from "@/lib/blog-posts"

type ViewportPosition = { scrollY: number; maxScroll: number }
type PostTableOfContentsProps = { articleId: string; chapters: BlogChapter[] }

const tableOfContentsLabel = "On This Page"
const scrollTolerance = 1

export function PostTableOfContents({ articleId, chapters }: PostTableOfContentsProps) {
  if (!chapters.length) {
    return null
  }
  return (
    <PostTableOfContentsNav articleId={articleId} chapters={chapters} />
  )
}

function PostTableOfContentsNav({ articleId, chapters }: PostTableOfContentsProps) {
  const { activeId, navRef } = useActivePostSection(articleId, chapters)
  const { listRef, activeRef } = useRevealActiveSection(activeId, chapters)

  return (
    <div className="post-toc-rail">
      <nav ref={navRef} aria-label={tableOfContentsLabel} className="post-toc-rail-nav">
        <p className="post-toc-title">{tableOfContentsLabel}</p>
        <ol ref={listRef} className="post-toc-list">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <TableOfContentsLink heading={chapter} activeId={activeId} activeRef={activeRef} />
              {chapter.sections.length > 0 && (
                <ol>
                  {chapter.sections.map((section) => (
                    <li key={section.id}>
                      <TableOfContentsLink heading={section} activeId={activeId} activeRef={activeRef} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  )
}

function TableOfContentsLink({
  heading: { id, title },
  activeId,
  activeRef,
}: {
  heading: Pick<BlogChapter, "id" | "title">
  activeId?: string
  activeRef: RefObject<HTMLAnchorElement | null>
}) {
  const active = id === activeId
  return (
    <a
      ref={active ? activeRef : undefined}
      className="py-0.5"
      href={`#${encodeURIComponent(id)}`}
      aria-current={active ? "location" : undefined}
    >
      {title}
    </a>
  )
}

function useActivePostSection(articleId: string, chapters: BlogChapter[]) {
  const [activeId, setActiveId] = useState<string | undefined>(chapters[0]?.id)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const article = document.getElementById(articleId)
    const nav = navRef.current
    if (!article || !nav) {
      return
    }

    let unsubscribe: (() => void) | undefined
    const visibilityObserver = new ResizeObserver(() => {
      const visible = nav.getClientRects().length > 0
      if (visible && !unsubscribe) {
        unsubscribe = subscribeToPostSections(article, nav, chapters, setActiveId)
      } else if (!visible && unsubscribe) {
        unsubscribe()
        unsubscribe = undefined
      }
    })
    visibilityObserver.observe(nav)

    return () => {
      visibilityObserver.disconnect()
      unsubscribe?.()
    }
  }, [articleId, chapters])

  return { activeId, navRef }
}

function useRevealActiveSection(activeId: string | undefined, chapters: BlogChapter[]) {
  const listRef = useRef<HTMLOListElement>(null)
  const activeRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    revealActiveSection(listRef.current, activeRef.current)
  }, [activeId, chapters])

  useEffect(() => {
    const list = listRef.current
    if (!list) {
      return
    }

    const revealActive = () => revealActiveSection(list, activeRef.current)
    let pendingFocusFrameId: number | null = null
    const revealAfterFocusLeaves = () => {
      pendingFocusFrameId = null
      if (!list.contains(document.activeElement)) {
        revealActive()
      }
    }

    const handleFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && list.contains(event.relatedTarget)) {
        return
      }
      if (pendingFocusFrameId !== null) {
        cancelAnimationFrame(pendingFocusFrameId)
      }
      pendingFocusFrameId = requestAnimationFrame(revealAfterFocusLeaves)
    }

    list.addEventListener("focusout", handleFocusOut)
    const resizeObserver = new ResizeObserver(revealActive)
    resizeObserver.observe(list)

    return () => {
      if (pendingFocusFrameId !== null) {
        cancelAnimationFrame(pendingFocusFrameId)
      }
      list.removeEventListener("focusout", handleFocusOut)
      resizeObserver.disconnect()
    }
  }, [])

  return { listRef, activeRef }
}

function subscribeToPostSections(
  article: HTMLElement,
  nav: HTMLElement,
  chapters: BlogChapter[],
  setActiveId: (id: string | undefined) => void
) {
  let anchoredId: string | undefined
  const sectionIdsFromEnd = chapters
    .flatMap((chapter) => [chapter.id, ...chapter.sections.map(({ id }) => id)])
    .reverse()
  const listenerController = new AbortController()
  const { signal } = listenerController
  let pendingFrameId: number | null = null

  const updateActiveSection = () => {
    pendingFrameId = null
    const viewport = {
      scrollY: window.scrollY,
      maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    }
    if (anchoredId && isAtAnchor(article, anchoredId, viewport)) {
      setActiveId(anchoredId)
      return
    }
    anchoredId = undefined
    setActiveId(findActiveSection(article, sectionIdsFromEnd, viewport))
  }

  const scheduleUpdate = () => {
    if (signal.aborted || pendingFrameId !== null) {
      return
    }
    pendingFrameId = requestAnimationFrame(updateActiveSection)
  }

  const onAnchorChange = (id: string) => {
    anchoredId = sectionIdsFromEnd.includes(id) ? id : undefined
    scheduleUpdate()
  }

  subscribeToAnchorChanges(nav, signal, onAnchorChange)
  window.addEventListener("scroll", scheduleUpdate, { passive: true, signal })
  window.addEventListener("resize", scheduleUpdate, { signal })
  const stopObserving = observeArticleLayout(article, scheduleUpdate)
  onAnchorChange(decodeSectionId(window.location.hash))

  return () => {
    listenerController.abort()
    stopObserving()
    if (pendingFrameId !== null) {
      cancelAnimationFrame(pendingFrameId)
    }
  }
}

function subscribeToAnchorChanges(nav: HTMLElement, signal: AbortSignal, onAnchor: (id: string) => void) {
  const readFragment = () => {
    onAnchor(decodeSectionId(window.location.hash))
  }

  nav.addEventListener(
    "click",
    (event) => {
      const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      if (event.defaultPrevented || event.button || modified) {
        return
      }
      const link = event.target instanceof Element ? event.target.closest("a[href^='#']") : null
      if (!(link instanceof HTMLAnchorElement)) {
        return
      }
      onAnchor(decodeSectionId(link.hash))
    },
    { signal }
  )
  window.addEventListener("hashchange", readFragment, { signal })
  window.addEventListener("pageshow", readFragment, { signal })
}

function observeArticleLayout(article: HTMLElement, scheduleUpdate: () => void) {
  const resizeObserver = new ResizeObserver(scheduleUpdate)
  resizeObserver.observe(article)
  for (const child of article.children) {
    resizeObserver.observe(child)
  }

  const mutationObserver = new MutationObserver((records) => {
    for (const { type, target, addedNodes, removedNodes } of records) {
      if (type !== "childList" || target !== article) {
        continue
      }
      for (const node of removedNodes) {
        if (node instanceof Element) {
          resizeObserver.unobserve(node)
        }
      }
      for (const node of addedNodes) {
        if (node instanceof Element && node.parentElement === article) {
          resizeObserver.observe(node)
        }
      }
    }
    scheduleUpdate()
  })
  mutationObserver.observe(article, { subtree: true, childList: true, attributes: true, characterData: true })
  article.addEventListener("load", scheduleUpdate, true)

  return () => {
    article.removeEventListener("load", scheduleUpdate, true)
    mutationObserver.disconnect()
    resizeObserver.disconnect()
  }
}

function isAtAnchor(article: HTMLElement, id: string, { scrollY, maxScroll }: ViewportPosition) {
  const targetScrollY = getSectionScrollY(article, id, scrollY)
  if (targetScrollY === undefined) {
    return false
  }
  const clampedScrollY = Math.max(0, Math.min(targetScrollY, maxScroll))
  return Math.abs(scrollY - clampedScrollY) <= scrollTolerance
}

function findActiveSection(
  article: HTMLElement,
  sectionIdsFromEnd: string[],
  { scrollY, maxScroll }: ViewportPosition
) {
  const atEnd = maxScroll > scrollTolerance && scrollY >= maxScroll - scrollTolerance
  let fallbackSectionId: string | undefined
  for (const id of sectionIdsFromEnd) {
    const targetScrollY = getSectionScrollY(article, id, scrollY)
    if (targetScrollY === undefined) {
      continue
    }
    fallbackSectionId = id
    const passedSection = targetScrollY <= scrollY + scrollTolerance
    if (atEnd || passedSection) {
      return id
    }
  }
  return fallbackSectionId
}

function getSectionScrollY(article: HTMLElement, id: string, scrollY: number) {
  const element = document.getElementById(id)
  if (!element || !article.contains(element)) {
    return undefined
  }
  return scrollY + element.getBoundingClientRect().top - (parseFloat(getComputedStyle(element).scrollMarginTop) || 0)
}

function revealActiveSection(list: HTMLOListElement | null, active: HTMLAnchorElement | null) {
  if (!list || !active) {
    return
  }
  const focusIsElsewhereInList = list.contains(document.activeElement) && document.activeElement !== active
  if (focusIsElsewhereInList) {
    return
  }
  if (list.clientHeight === 0 || list.clientHeight >= list.scrollHeight) {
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

function decodeSectionId(hash: string) {
  const fragment = hash.slice(1)
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}
