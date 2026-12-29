import {
  fromMarkdown,
} from "mdast-util-from-markdown"
import {
  parse,
} from "yaml"

import {
  isPhotoFilename,
} from "./paths"

interface Part {
  text: string
  files?: string[]
}

export function parseMoment(source: string) {
  const {
    publishedAt,
    body,
  } = parseFrontmatter(source)
  const {
    parts,
    files,
  } = parseBody(body)

  return {
    publishedAt,
    parts,
    files,
  }
}

const frontmatterPattern = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/

function parseFrontmatter(source: string) {
  const frontmatterMatch = frontmatterPattern.exec(source)

  if (!frontmatterMatch) {
    throw new Error("Missing frontmatter.")
  }

  const frontmatter: unknown = parse(frontmatterMatch[1], {
    maxAliasCount: 0,
  })

  const hasOnlyPublishedAt =
    frontmatter !== null &&
    typeof frontmatter === "object" &&
    Object.keys(frontmatter).length === 1 &&
    "publishedAt" in frontmatter

  if (!hasOnlyPublishedAt) {
    throw new Error("Expected publishedAt as the only frontmatter field.")
  }

  const publishedAt = parsePublishedAt(frontmatter.publishedAt)
  const body = source.slice(frontmatterMatch[0].length)

  return {
    publishedAt,
    body,
  }
}

const publishedAtPattern = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/

function parsePublishedAt(date: unknown) {
  const hasValidPublishedAtFormat = typeof date === "string" && publishedAtPattern.test(date)

  if (!hasValidPublishedAtFormat) {
    throw new Error("date must include time and timezone.")
  }

  const datePart = date.slice(0, 10)
  const calendarDate = new Date(datePart)
  const hasFiniteCalendarTime = Number.isFinite(calendarDate.getTime())
  const isValidCalendarDate = hasFiniteCalendarTime && calendarDate.toISOString().slice(0, 10) === datePart

  const isHour24 = date.slice(11, 13) === "24"

  const instant = new Date(date)
  const timestamp = instant.getTime()
  const utcYear = instant.getUTCFullYear()
  const isSupportedInstant =
    Number.isFinite(timestamp) &&
    utcYear >= 0 &&
    utcYear <= 9999

  if (
    !isValidCalendarDate ||
    isHour24 ||
    !isSupportedInstant
  ) {
    throw new Error("Invalid publishedAt.")
  }

  const isFutureDate = timestamp > Date.now()

  if (isFutureDate) {
    throw new Error("publishedAt cannot be in the future.")
  }

  return instant.toISOString()
}

const linkStartPattern = /\[[^\]\n]*\]\(/

function parseBody(body: string) {
  const {
    children,
  } = fromMarkdown(body)
  const [paragraph] = children

  const isSingleParagraph = children.length === 1 && paragraph.type === "paragraph"

  if (!isSingleParagraph) {
    throw new Error("Expected a single paragraph.")
  }

  const files = new Set<string>()
  const parts: Part[] = []

  for (const node of paragraph.children) {
    const isSupportedText = isTextNode(node) && !linkStartPattern.test(node.value)

    if (isSupportedText) {
      parts.push({
        text: node.value.replace(/\r?\n/g, " "),
      })

      continue
    }

    const photo = parsePhotoReference(node)

    for (const filename of photo.files) {
      const isDuplicateFilename = files.has(filename)

      if (isDuplicateFilename) {
        throw new Error(`Duplicate photo reference: ${filename}.`)
      }

      files.add(filename)
    }

    parts.push(photo)
  }

  const hasPhotoReferences = files.size > 0

  if (!hasPhotoReferences) {
    throw new Error("Expected at least one photo reference.")
  }

  return {
    parts,
    files: [...files],
  }
}

type Paragraph = Extract<
  ReturnType<typeof fromMarkdown>["children"][number],
  {
    type: "paragraph"
  }
>

function parsePhotoReference(node: Paragraph["children"][number]) {
  const isUntitledLink = node.type === "link" && !node.title

  if (!isUntitledLink || !node.children.every(isTextNode)) {
    throw new Error("Only text and photo links are supported.")
  }

  const text = node.children.map((child) => child.value).join("")
  const filenames = node.url.split(",").map((filename) => decodeURIComponent(filename))

  const hasValidPhotoReference = Boolean(text.trim()) && filenames.every(isPhotoFilename)

  if (!hasValidPhotoReference) {
    throw new Error("Invalid photo reference.")
  }

  return {
    text,
    files: filenames,
  }
}

function isTextNode(node: Paragraph["children"][number]) {
  return node.type === "text"
}
