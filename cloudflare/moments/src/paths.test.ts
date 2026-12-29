import {
  describe,
  expect,
  expectTypeOf,
  it,
} from "vitest"

import {
  imageType,
  isMomentKey,
  isPhotoFilename,
  isPhotoKey,
  recordId,
} from "./paths"

const id = "20240229-235959"

describe("isMomentKey", () => {
  it.each([id, "20240101-000000"])("accepts %j", (key) => {
    expect(isMomentKey(key)).toBe(true)
  })

  it.each([
    null,
    123,
    "",
    "20230229-120000",
    "20241301-000000",
    "20240101-240000",
    "20240101-000060",
    "20240101-000000/",
  ])("rejects %j", (key) => {
    expect(isMomentKey(key)).toBe(false)
  })

  it.each(["invalid", 1])("retains possible strings after rejecting %j", (key: string | number) => {
    if (isMomentKey(key)) {
      throw new Error("Expected invalid moment key.")
    }
    expectTypeOf(key).toEqualTypeOf<string | number>()
  })
})

describe("isPhotoFilename", () => {
  it.each(["photo.jpg", "photo.JPEG", "a.webp", "a.avif", "a.png", "photo.large.jpg", "a#b.jpg", "a?b.jpg"])(
    "accepts %j",
    (name) => {
      expect(isPhotoFilename(name)).toBe(true)
    }
  )

  it.each([
    ".jpg",
    "photo",
    "photo.",
    "photo.gif",
    "#a.jpg",
    "?a.jpg",
    "https:a.jpg",
    "HTTPS:a.jpg",
    "a/b.jpg",
    "a\\b.jpg",
    "a\u0000.jpg",
    "a\u007f.jpg",
  ])("rejects %j", (name) => {
    expect(isPhotoFilename(name)).toBe(false)
  })
})

describe("imageType", () => {
  it.each([
    ["a.jpg", "image/jpeg"],
    ["a.JPEG", "image/jpeg"],
    ["a.webp", "image/webp"],
    ["a.avif", "image/avif"],
    ["a.png", "image/png"],
  ])("maps %s", (name, type) => {
    expect(imageType(`${id}/${name}`)).toBe(type)
  })

  it.each(["", id, `${id}/a.jpg/`, `${id}/a.jpg/extra`, "invalid/a.jpg"])("rejects %j", (key) => {
    expect(imageType(key)).toBeUndefined()
  })
})

describe("isPhotoKey", () => {
  it("accepts a photo key", () => {
    expect(isPhotoKey(`${id}/a.jpg`)).toBe(true)
  })

  it.each([null, 1, {}, `${id}/a.jpg/`, `${id}/index.md`])("rejects %j", (key) => {
    expect(isPhotoKey(key)).toBe(false)
  })

  it.each(["invalid", 1])("retains possible strings after rejecting %j", (key: string | number) => {
    if (isPhotoKey(key)) {
      throw new Error("Expected invalid photo key.")
    }
    expectTypeOf(key).toEqualTypeOf<string | number>()
  })
})

describe("recordId", () => {
  it.each(["index.md", "photo.PNG"])("extracts the ID from %s", (name) => {
    expect(recordId(`moments/${id}/${name}`)).toBe(id)
  })

  it.each([
    null,
    1,
    {},
    `moments/${id}`,
    `moments/${id}/`,
    `moments/${id}/index.md/`,
    `moments/${id}/photo.jpg/extra`,
    `other/${id}/photo.jpg`,
    "moments/invalid/index.md",
    `moments/${id}/other.md`,
  ])("rejects %j", (path) => {
    expect(recordId(path)).toBeUndefined()
  })
})
