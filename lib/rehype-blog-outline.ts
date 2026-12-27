import {
  relative,
  resolve,
  sep,
} from "node:path"

import {
  valueToEstree,
} from "estree-util-value-to-estree"
import {
  define,
} from "unist-util-mdx-define"

import type {
  BlogChapter,
} from "./blog-posts"

type DefineParameters = Parameters<typeof define>
type RehypeRoot = Extract<
  DefineParameters[0],
  {
    type: "root"
  }
>
type EstreeProgram = Extract<
  DefineParameters[0],
  {
    type: "Program"
  }
>
type MdxExpression = {
  type: string
  data?: {
    estree?: EstreeProgram
  }
}
type MdxNode = MdxExpression & {
  name?: string
  tagName?: string
  value?: string
  children?: MdxNode[]
  properties?: Record<string, unknown>
  attributes?: {
    type: string
    name?: string
    value?: string | MdxExpression | null
  }[]
}

export default function rehypeBlogOutline(contentDirectory: string) {
  const contentDirectories = [contentDirectory, resolve(contentDirectory, "../e2e/fixtures/content")]

  return (tree: RehypeRoot & MdxNode, file: DefineParameters[1]) => {
    const isBlogPost = contentDirectories.some((directory) => {
      const [category, filename, ...rest] = relative(directory, file.path).split(sep)

      return (
        category &&
        category !== ".." &&
        filename?.endsWith(".mdx") &&
        !rest.length
      )
    })

    if (!isBlogPost) {
      return
    }

    const headings = []
    const reservedIds = new Set(["blog-post-content"])
    const usedIds = new Set(reservedIds)

    for (const node of descendants(tree)) {
      const id = staticId(node)

      if (id) {
        reservedIds.add(id)
      }
      const tag = node.type === "element" ? node.tagName : node.name

      if (tag === "h2" || tag === "h3") {
        headings.push({
          node,
          tag,
          id,
        })
      } else if (id) {
        usedIds.add(id)
      }
    }

    const outline: BlogChapter[] = []
    let chapter: BlogChapter | undefined

    for (const {
      node,
      tag,
      id,
    } of headings) {
      if (tag === "h2") {
        chapter = undefined
      }
      const explicitId = jsxAttribute(node, "id")?.value

      if (
        id === undefined &&
        typeof explicitId === "object" &&
        explicitId?.type === "mdxJsxAttributeValueExpression"
      ) {
        continue
      }

      const title = headingText(node).trim()
      const slug = title
        .toLowerCase()
        .normalize("NFC")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
      const base = id || `section-${slug || "heading"}`
      let anchor = base

      if (!id || usedIds.has(id)) {
        for (let suffix = 2; reservedIds.has(anchor) || usedIds.has(anchor); suffix++) {
          anchor = `${base}-${suffix}`
        }
      }
      usedIds.add(anchor)
      setAttribute(node, "id", anchor)
      if (node.properties?.tabIndex === undefined && !jsxAttribute(node, "tabIndex")) {
        setAttribute(node, "tabIndex", -1)
      }

      if (!title) {
        continue
      }
      const heading = {
        id: anchor,
        title,
      }

      if (tag === "h2") {
        chapter = {
          ...heading,
          sections: [],
        }
        outline.push(chapter)
      } else {
        chapter?.sections.push(heading)
      }
    }

    define(tree, file, {
      __blogOutline: valueToEstree(outline),
    })
  }
}

function* descendants(node: MdxNode): IterableIterator<MdxNode> {
  for (const child of node.children ?? []) {
    yield child
    yield* descendants(child)
  }
}

function literalExpression(node: MdxExpression) {
  const statement = node.data?.estree?.body[0]
  const expression = statement?.type === "ExpressionStatement" ? statement.expression : undefined

  return expression?.type === "Literal" && typeof expression.value === "string" ? expression.value : undefined
}

function headingText(node: MdxNode): string {
  if (node.type === "text") {
    return node.value ?? ""
  }
  if (node.type === "mdxTextExpression") {
    return literalExpression(node) ?? ""
  }

  return (node.children ?? []).map(headingText).join("")
}

function jsxAttribute(node: MdxNode, name: string) {
  return node.attributes?.find((attribute) => attribute.type === "mdxJsxAttribute" && attribute.name === name)
}

function staticId(node: MdxNode) {
  const attribute = jsxAttribute(node, "id")
  const value = node.properties?.id ?? attribute?.value

  if (typeof value === "string") {
    return value
  }
  const expression = attribute?.value

  return expression && typeof expression === "object" ? literalExpression(expression) : undefined
}

function setAttribute(node: MdxNode, name: "id" | "tabIndex", value: string | number) {
  if (node.type === "element") {
    const properties = (node.properties ??= {})
    properties[name] = value
  } else {
    const attribute = jsxAttribute(node, name)

    if (attribute) {
      attribute.value = String(value)
    } else {
      ;(node.attributes ??= []).push({
        type: "mdxJsxAttribute",
        name,
        value: String(value),
      })
    }
  }
}
