import matter from "gray-matter"

const openingDelimiter = /^\uFEFF?---[ \t]*(?:\r?\n|$)/
const closingDelimiter = /(?:^|\r?\n)---[ \t]*(?:\r?\n|$)/
const publicationDateFormat = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/

export function parseBlogPostMetadata(source: string, path: string) {
  const yaml = extractFrontmatter(source, path)

  if (yaml === undefined) {
    return
  }

  const frontmatter = parseYaml(yaml, path)

  if (
    !frontmatter ||
    typeof frontmatter !== "object" ||
    !("status" in frontmatter) ||
    frontmatter.status !== "published"
  ) {
    return
  }

  const title = "title" in frontmatter ? frontmatter.title : undefined
  const publishedAt = publicationDate("publishedAt" in frontmatter ? frontmatter.publishedAt : undefined)

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !publishedAt
  ) {
    throw new Error(
      `Invalid blog post metadata in ${path}. Expected title and a quoted publishedAt date or UTC ISO timestamp.`
    )
  }

  const description = "description" in frontmatter ? frontmatter.description : undefined

  if (description !== undefined && typeof description !== "string") {
    throw new Error(`Invalid blog post metadata in ${path}. Expected description to be a string.`)
  }

  const showOnHome = "showOnHome" in frontmatter ? frontmatter.showOnHome : true

  if (typeof showOnHome !== "boolean") {
    throw new Error(`Invalid blog post metadata in ${path}. Expected showOnHome to be a boolean.`)
  }

  return {
    title,
    publishedAt,
    description: description?.trim() || undefined,
    showOnHome,
  }
}

function extractFrontmatter(source: string, path: string) {
  const opening = openingDelimiter.exec(source)

  if (!opening) {
    return
  }

  const body = source.slice(opening[0].length)
  const closing = closingDelimiter.exec(body)

  if (!closing) {
    throw new Error(`Missing closing frontmatter delimiter in ${path}.`)
  }

  return body.slice(0, closing.index)
}

function parseYaml(yaml: string, path: string): unknown {
  const delimiter = "\0"

  if (yaml.includes(delimiter)) {
    throw new Error(`Invalid YAML frontmatter in ${path}.`)
  }

  try {
    // Gray-matter treats any line starting with its closing delimiter as the end of the header.
    return matter(`---\n${yaml}\n${delimiter}`, {
      language: "yaml",
      delimiters: ["---", delimiter],
    }).data
  } catch (cause) {
    throw new Error(`Invalid YAML frontmatter in ${path}.`, {
      cause,
    })
  }
}

function publicationDate(value: unknown) {
  if (typeof value !== "string" || !publicationDateFormat.test(value)) {
    return
  }

  const date = new Date(value)

  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value.slice(0, 10)) {
    return
  }

  return date.toISOString()
}
