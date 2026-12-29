import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  parseMoment,
} from "./markdown"

const now = "2025-01-01T00:00:00.000Z"

function moment(body: string, publishedAt = "2024-02-29T12:34:56Z") {
  return `---\npublishedAt: ${publishedAt}\n---\n${body}`
}

describe("parseMoment", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse(now))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("parses BOM, CRLF, text and decoded photo links in order", () => {
    const source =
      "\uFEFF---\r\npublishedAt: 2024-02-29T21:34:56+09:00\r\n---\r\nHello\r\nworld [first](z.jpg,b%20c.png) and [second](a.webp)"

    expect(parseMoment(source)).toEqual({
      publishedAt: "2024-02-29T12:34:56.000Z",
      parts: [
        {
          text: "Hello world ",
        },
        {
          text: "first",
          files: ["z.jpg", "b c.png"],
        },
        {
          text: " and ",
        },
        {
          text: "second",
          files: ["a.webp"],
        },
      ],
      files: ["z.jpg", "b c.png", "a.webp"],
    })
  })

  it("accepts a timestamp equal to the current instant", () => {
    expect(parseMoment(moment("[photo](a.jpg)", now)).publishedAt).toBe(now)
  })

  it("keeps an encoded comma inside the decoded filename", () => {
    expect(parseMoment(moment("[p](a.jpg%2Cb.png,c.webp)"))).toEqual({
      publishedAt: "2024-02-29T12:34:56.000Z",
      parts: [
        {
          text: "p",
          files: ["a.jpg,b.png", "c.webp"],
        },
      ],
      files: ["a.jpg,b.png", "c.webp"],
    })
  })

  it("normalizes an offset within UTC year zero", () => {
    expect(parseMoment(moment("[photo](a.jpg)", "0000-01-02T00:30:00+01:00")).publishedAt).toBe(
      "0000-01-01T23:30:00.000Z"
    )
  })

  it("rejects a timestamp after the current instant", () => {
    expect(() => parseMoment(moment("[photo](a.jpg)", "2025-01-01T00:00:00.001Z"))).toThrow(
      "publishedAt cannot be in the future."
    )
  })

  it.each(["", "publishedAt: 2024-01-01", "---\npublishedAt: 2024-01-01\n"])(
    "rejects missing or unclosed frontmatter %j",
    (source) => {
      expect(() => parseMoment(source)).toThrow("Missing frontmatter.")
    }
  )

  it.each(["other: value", "publishedAt: 2024-01-01T00:00:00Z\nextra: value", "[]", "null"])(
    "rejects unexpected frontmatter %j",
    (frontmatter) => {
      expect(() => parseMoment(`---\n${frontmatter}\n---\n[photo](a.jpg)`)).toThrow(
        "Expected publishedAt as the only frontmatter field."
      )
    }
  )

  it.each(["2024-01-01", "2024-01-01T12:00:00", "2024-01-01 12:00:00Z", "42"])(
    "rejects a timestamp without the required time and timezone %j",
    (date) => {
      expect(() => parseMoment(moment("[photo](a.jpg)", date))).toThrow("date must include time and timezone.")
    }
  )

  it.each([
    "2023-02-29T12:00:00Z",
    "2024-13-01T12:00:00Z",
    "2024-01-01T24:00:00Z",
    "2024-01-01T12:60:00Z",
    "2024-01-01T12:00:00+25:00",
    "0000-01-01T00:00:00+01:00",
    "9999-12-31T23:59:59-01:00",
  ])("rejects invalid or normalized timestamps %j", (date) => {
    expect(() => parseMoment(moment("[photo](a.jpg)", date))).toThrow("Invalid publishedAt.")
  })

  it.each(["", "first\n\n[photo](a.jpg)", "# [photo](a.jpg)"])("requires exactly one paragraph for %j", (body) => {
    expect(() => parseMoment(moment(body))).toThrow("Expected a single paragraph.")
  })

  it.each([
    "**bold** [photo](a.jpg)",
    "![photo](a.jpg)",
    '[photo](a.jpg "title")',
    "[**photo**](a.jpg)",
    "[broken](a.jpg",
  ])("rejects unsupported or malformed inline syntax %j", (body) => {
    expect(() => parseMoment(moment(body))).toThrow("Only text and photo links are supported.")
  })

  it.each(["[photo](file.txt)", "[photo](folder/a.jpg)", "[ ](a.jpg)"])(
    "rejects invalid photo references %j",
    (body) => {
      expect(() => parseMoment(moment(body))).toThrow("Invalid photo reference.")
    }
  )

  it("requires at least one photo reference", () => {
    expect(() => parseMoment(moment("plain text"))).toThrow("Expected at least one photo reference.")
  })

  it.each(["[photo](a.jpg,a.jpg)", "[first](a%20b.jpg) [second](a%20b.jpg)", "[first](a.jpg) [second](%61.jpg)"])(
    "rejects duplicate decoded filenames in %j",
    (body) => {
      expect(() => parseMoment(moment(body))).toThrow("Duplicate photo reference")
    }
  )

  it("reports invalid frontmatter before invalid content", () => {
    expect(() => parseMoment("---\nother: value\n---\n# invalid")).toThrow(
      "Expected publishedAt as the only frontmatter field."
    )
  })

  it("reports a duplicate photo before later unsupported content", () => {
    expect(() => parseMoment(moment("[first](a.jpg) [second](a.jpg) **bold**"))).toThrow(
      "Duplicate photo reference: a.jpg."
    )
  })
})
