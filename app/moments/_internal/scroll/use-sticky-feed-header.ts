import {
  type RefObject,
  useCallback,
} from "react"

import {
  createPixelVariables,
} from "../pixel-variables"

export function useStickyFeedHeader(
  header: RefObject<HTMLDivElement | null>,
  yearGroups: RefObject<HTMLDivElement | null>,
  onDetach: () => void
) {
  return useCallback(
    (container: HTMLDivElement | null) => {
      if (!container) {
        return
      }

      const element = header.current
      const groups = yearGroups.current

      if (!element || !groups) {
        return onDetach
      }

      const containerVariables = createPixelVariables(container)
      const groupVariables = createPixelVariables(groups)
      let clippedList: HTMLElement | null = null
      let listVariables: ReturnType<typeof createPixelVariables> | undefined
      const updateClipping = () => {
        const boundary = headerBottom(element)

        clipAbove(groups, boundary, groupVariables, "--moments-group-clip")

        const heading = overlappingYearHeading(groups, boundary)
        const list = heading?.element.nextElementSibling
        const currentList = list instanceof HTMLElement ? list : null

        if (clippedList !== currentList) {
          listVariables?.dispose()
          clippedList = currentList
          listVariables = currentList ? createPixelVariables(currentList) : undefined
        }

        if (
          currentList &&
          heading &&
          listVariables
        ) {
          clipAbove(currentList, heading.bottom, listVariables, "--moments-list-clip")
        }
      }

      const updateStickyOffset = () => {
        const stickyInset = Number.parseFloat(getComputedStyle(element).top)
        const titleHeight = headerBottom(element) - element.getBoundingClientRect().top

        containerVariables.set("--moments-header", stickyInset + titleHeight)
        updateClipping()
      }

      const observer = new ResizeObserver(updateStickyOffset)
      updateStickyOffset()
      observer.observe(element)
      observer.observe(container)
      window.addEventListener("scroll", updateClipping, {
        passive: true,
      })
      window.addEventListener("resize", updateClipping)

      return () => {
        onDetach()
        observer.disconnect()
        containerVariables.dispose()
        groupVariables.dispose()
        listVariables?.dispose()

        window.removeEventListener("scroll", updateClipping)
        window.removeEventListener("resize", updateClipping)
      }
    },
    [header, onDetach, yearGroups]
  )
}

export function headerBottom(header: HTMLDivElement) {
  const controls = header.querySelector('[role="group"]')

  return Math.max(header.getBoundingClientRect().bottom, controls?.getBoundingClientRect().bottom ?? 0)
}

export function overlappingYearHeading(groups: HTMLDivElement | null, boundary: number) {
  for (const element of groups?.querySelectorAll(":scope > section > h2") ?? []) {
    const {
      top,
      bottom,
    } = element.getBoundingClientRect()

    if (top > boundary + 1) {
      break
    }

    if (bottom > boundary) {
      return {
        element,
        bottom,
      }
    }
  }
}

function clipAbove(
  element: HTMLElement,
  boundary: number,
  variables: ReturnType<typeof createPixelVariables>,
  name: `--${string}`
) {
  const overlap = Math.ceil(boundary - element.getBoundingClientRect().top)

  if (overlap > 0) {
    variables.set(name, overlap)
  } else {
    variables.clear(name)
  }
}
