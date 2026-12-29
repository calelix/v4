import {
  describe,
  expect,
  it,
} from "vitest"

import {
  dateFromKey,
} from "./paths"

describe("dateFromKey", () => {
  it.each([
    ["2024/02/29.md", "2024-02-29"],
    ["2023/01/01.md", "2023-01-01"],
  ])("extracts the date from %s", (key, date) => {
    expect(dateFromKey(key)).toBe(date)
  })

  it.each([
    null,
    123,
    {},
    "",
    "2023/02/29.md",
    "2024/13/01.md",
    "2024/01/00.md",
    "2024/1/01.md",
    "diary/2024/01/01.md",
    "2024/01/01.md/extra",
    "2024/01/01.MD",
  ])("rejects %j", (key) => {
    expect(dateFromKey(key)).toBeNull()
  })
})
