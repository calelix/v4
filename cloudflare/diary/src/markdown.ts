import {
  fromMarkdown,
} from "mdast-util-from-markdown"

const checkedLine = /^- \[[xX]\][ \t]+(.+)$/
const frontmatterStart = /^(?:[ \t]*\n)*---[ \t]*\n/
const frontmatterEnd = /^(?:---|\.\.\.)[ \t]*(?:\n|$)/m
const commentDelimiter = /<!--|-->|%%/g

interface MarkdownNode {
  type: string
  position?: ReturnType<typeof fromMarkdown>["position"]
  children?: MarkdownNode[]
}

interface LiteralRange {
  start: number
  end: number
  isCode: boolean
}

export function publishedLines(markdown: string): string[] {
  const source = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
  const opening = frontmatterStart.exec(source)
  let body = source

  if (opening) {
    const frontmatter = source.slice(opening[0].length)
    const closing = frontmatterEnd.exec(frontmatter)

    if (!closing) {
      return []
    }

    body = frontmatter.slice(closing.index + closing[0].length)
  }

  const originalTree = fromMarkdown(body)
  const content = stripComments(body, originalTree)
  const tree = content === body ? originalTree : fromMarkdown(content)
  const originalLines = body.split("\n")
  const contentLines = content.split("\n")
  const published: string[] = []

  for (const node of tree.children) {
    if (node.type !== "list") {
      continue
    }

    for (const item of node.children) {
      const start = item.position?.start
      const [paragraph] = item.children

      if (
        start?.column !== 1 ||
        paragraph?.type !== "paragraph" ||
        paragraph.position?.end.line !== start.line ||
        !paragraph.children.every((child) => child.type === "text")
      ) {
        continue
      }

      const index = start.line - 1
      const text = checkedLine.exec(contentLines[index])?.[1].trim()

      if (
        text &&
        !text.includes("\0") &&
        checkedLine.test(originalLines[index])
      ) {
        published.push(text)
      }
    }
  }

  return published
}

function collectLiteralRanges(node: MarkdownNode, ranges: LiteralRange[]): void {
  const isCode = node.type === "code" || node.type === "inlineCode"

  if (isCode || node.type === "html") {
    const start = node.position?.start.offset
    const end = node.position?.end.offset

    if (start !== undefined && end !== undefined) {
      ranges.push({
        start,
        end,
        isCode,
      })
    }
  }

  for (const child of node.children ?? []) {
    collectLiteralRanges(child, ranges)
  }
}

function stripComments(source: string, tree: ReturnType<typeof fromMarkdown>): string {
  const ranges: LiteralRange[] = []
  collectLiteralRanges(tree, ranges)

  let rangeIndex = 0
  let copyFrom = 0
  let opening:
    | {
        start: number
        closing: string
      }
    | undefined
  const content: string[] = []

  for (const {
    0: marker,
    index,
  } of source.matchAll(commentDelimiter)) {
    while (ranges[rangeIndex]?.end <= index) {
      rangeIndex++
    }

    const range = ranges[rangeIndex]
    const inRange = range && range.start <= index

    if (!opening) {
      if (marker !== "-->" && !(inRange && range.isCode)) {
        opening = {
          start: index,
          closing: marker === "<!--" ? "-->" : "%%",
        }
      }

      continue
    }

    if (marker !== opening.closing) {
      continue
    }

    const end = index + marker.length
    const overlapsLiteral = inRange && (range.isCode || range.start > opening.start)

    if (overlapsLiteral) {
      const htmlClose = source.indexOf("-->", range.start + 4)
      const followsClosedHtmlComment =
        !range.isCode &&
        source.startsWith("<!--", range.start) &&
        htmlClose !== -1 &&
        htmlClose + 3 <= index &&
        !source.slice(end, range.end).trim()

      if (!followsClosedHtmlComment) {
        break
      }
    }

    const lineBreaks = source.slice(opening.start, end).replace(/[^\n]/g, "")

    content.push(source.slice(copyFrom, opening.start))
    if (lineBreaks) {
      content.push(`\0${lineBreaks}`)
    }

    copyFrom = end
    opening = undefined
  }

  content.push(opening ? `${source.slice(copyFrom, opening.start)}\0` : source.slice(copyFrom))

  return content.join("")
}
