import {
  describe,
  expect,
  it,
} from "vitest"

import {
  publishedLines,
} from "./markdown"

describe("publishedLines", () => {
  it("returns explicit checked diary text in source order", () => {
    const markdown = [
      "# Test notes",
      "",
      "- [x]   First public line.  ",
      "- [ ] Unchecked draft.",
      "- [X] 다음 예시입니다.",
      "- Unmarked draft.",
      "- [x]   ",
      "",
      "A standalone draft.",
      "",
      "- [x] Last public line.",
    ].join("\n")

    expect(publishedLines(markdown)).toEqual(["First public line.", "다음 예시입니다.", "Last public line."])
  })

  it("excludes quotes, nested and indented items, fences, and continued paragraphs", () => {
    const markdown = [
      "> - [x] Quoted.",
      "",
      "- [x] Public parent.",
      "  - [x] Nested.",
      "",
      "  - [x] Indented.",
      "",
      "```md",
      "- [x] Fenced.",
      "```",
      "",
      "    - [x] Indented code.",
      "",
      "+ [x] Other bullet.",
      "1. [x] Ordered item.",
      "- [x]No space.",
      "- [x] Continued item.",
      "  Draft continuation.",
      "",
      "- [x] Public sibling.",
    ].join("\n")

    expect(publishedLines(markdown)).toEqual(["Public parent.", "Public sibling."])
  })

  it("omits frontmatter, comment contents, and unchecked text across CRLF lines", () => {
    const markdown = [
      "\uFEFF---",
      "- [x] Frontmatter metadata.",
      "---",
      "<!--",
      "- [x] HTML comment.",
      "-->",
      "%%",
      "- [x] Obsidian comment.",
      "%%",
      "",
      "- [x] Public text. <!-- Private HTML annotation. -->",
      "- [X] Other public text. %% Private Obsidian annotation. %%",
      "- [ ] Withheld.",
      "",
      "- [x] Starts a multiline comment. %%",
      "- [x] Still private.",
      "%%",
      "- [x] Final public text.",
    ].join("\r\n")

    expect(publishedLines(markdown)).toEqual(["Public text.", "Other public text.", "Final public text."])
  })

  it("withholds ambiguous unchecked markers and hidden inline metadata", () => {
    const markdown = [
      "<!-- Prefix. -->- [x] A comment removal must not create a marker.",
      "",
      "- [x] [Link label](https://example.test/private)",
      '- [x] <span title="Private HTML attribute">Label</span>',
      "- [x] %% Only a private comment. %%",
      "- [x] Starts an unclosed inline comment. <!--",
      "- [x] In the unclosed comment.",
    ].join("\n")

    expect(publishedLines(markdown)).toEqual([])
  })

  it("withholds an Obsidian comment after a literal inline delimiter", () => {
    const markdown = ["예시: `%%`", "", "%%", "", "- [x] Private text.", "", "%%"].join("\n")

    expect(publishedLines(markdown)).toEqual([])
  })

  it.each(["%%", "<!--"])("publishes checked text after a fence containing %s", (delimiter) => {
    const markdown = ["```md", delimiter, "- [x] Fenced text.", "```", "", "- [x] Public text."].join("\n")

    expect(publishedLines(markdown)).toEqual(["Public text."])
  })

  it("withholds checked text when a possible Obsidian closer overlaps code", () => {
    const markdown = [
      "- [x] Public before the comment.",
      "",
      "%%",
      "",
      "`%%`",
      "",
      "- [x] Private text.",
      "",
      "%%",
    ].join("\n")

    expect(publishedLines(markdown)).toEqual(["Public before the comment."])
  })

  it("withholds checked text when a possible Obsidian closer overlaps an HTML comment", () => {
    const markdown = ["%%", "<!--", "%%", "", "- [x] Private text.", "", "-->"].join("\n")

    expect(publishedLines(markdown)).toEqual([])
  })

  it("publishes checked text after an Obsidian comment containing a complete HTML comment", () => {
    const markdown = ["%%", "<!-- Private annotation. --> %%", "", "- [x] Public text."].join("\n")

    expect(publishedLines(markdown)).toEqual(["Public text."])
  })

  it("withholds checked-looking lines in unclosed frontmatter", () => {
    expect(publishedLines("---\n- [x] Frontmatter metadata.")).toEqual([])
  })
})
