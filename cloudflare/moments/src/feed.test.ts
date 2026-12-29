import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  readFeed,
  visiblePhoto,
} from "./feed"
import {
  saveRecord,
  type RecordData,
} from "./records"
import {
  createTestDatabase,
} from "./test-database"

const publishedAt = "2023-12-31T15:00:00.000Z"
const firstMoment = "20240101-000000"
const secondMoment = "20240101-000001"
const firstPhoto = `${firstMoment}/a.jpg`

interface FeedBody {
  items: {
    key: string
  }[]
  anchorKey: string | null
  newerCursor: string | null
  olderCursor: string | null
}

let database: ReturnType<typeof createTestDatabase>

beforeEach(() => {
  database = createTestDatabase()
})

afterEach(() => {
  database.sqlite.close()
})

function requestFeed(path: string, params?: Record<string, string>) {
  const url = new URL(path, "https://example.com/api/moments/")

  if (params) {
    url.search = new URLSearchParams(params).toString()
  }

  return readFeed(database.db, url)
}

async function page(kind: "posts" | "grid", params?: Record<string, string>) {
  const response = await requestFeed(kind, params)
  expect(response.status).toBe(200)
  expect(response.headers.get("Cache-Control")).toBe("no-store")
  expect(response.headers.get("Content-Type")).toBe("application/json")

  return response.json<FeedBody>()
}

function keys(items: FeedBody["items"]) {
  return items.map((item) => item.key)
}

function saveMoment(moment: string, photos: RecordData["photos"], date = publishedAt) {
  return saveRecord(database.db, moment, {
    publishedAt: date,
    content: JSON.stringify({
      parts: ["Sample"],
    }),
    etag: "post-v1",
    photos,
  })
}

describe("readFeed", () => {
  const secondPhoto = `${firstMoment}/b.jpg`

  it.each([
    ["posts", [firstMoment]],
    ["grid", [firstPhoto, secondPhoto]],
  ] as const)("serves the same %s feed on both API paths", async (kind, expectedKeys) => {
    await saveMoment(firstMoment, [
      {
        key: firstPhoto,
        etag: "photo-a",
      },
      {
        key: secondPhoto,
        etag: "photo-b",
      },
    ])
    const unversioned = await requestFeed(kind)
    const v2 = await requestFeed("v2/" + kind)

    expect(unversioned.status).toBe(200)
    expect(v2.status).toBe(200)
    expect(v2.headers.get("Cache-Control")).toBe(unversioned.headers.get("Cache-Control"))
    const expected = await unversioned.json<FeedBody>()
    expect(keys(expected.items)).toEqual(expectedKeys)
    expect(await v2.json()).toEqual(expected)
  })

  it("pages posts in both directions when publication timestamps tie", async () => {
    const moments = Array.from(
      {
        length: 21,
      },
      (_, index) => `20240101-0000${String(index).padStart(2, "0")}`
    )
    const oldest = "20240102-000000"
    await saveMoment(
      oldest,
      [
        {
          key: `${oldest}/a.jpg`,
          etag: "old-photo",
        },
      ],
      "2023-12-31T14:59:59.000Z"
    )
    for (const moment of moments) {
      await saveMoment(moment, [
        {
          key: `${moment}/z.jpg`,
          etag: "photo-z",
        },
        {
          key: `${moment}/a.jpg`,
          etag: "photo-a",
        },
      ])
    }

    const recent = await page("posts")
    const newest = moments.at(-1)
    expect(keys(recent.items)).toEqual(moments.slice(1).toReversed())
    expect(recent.items[0]).toEqual({
      key: newest,
      moment: newest,
      year: 2024,
      parts: ["Sample"],
      photos: [
        {
          key: `${newest}/z.jpg`,
          etag: "photo-z",
        },
        {
          key: `${newest}/a.jpg`,
          etag: "photo-a",
        },
      ],
    })
    expect(recent.anchorKey).toBeNull()
    expect(recent.newerCursor).toBeNull()

    const older = await page("posts", {
      cursor: recent.olderCursor ?? "",
    })
    expect(keys(older.items)).toEqual([firstMoment, oldest])
    expect(older.olderCursor).toBeNull()

    const newer = await page("posts", {
      cursor: older.newerCursor ?? "",
    })
    expect(newer).toEqual(recent)
  })

  it("pages grid photos by position within the same moment in both directions", async () => {
    const photos = Array.from(
      {
        length: 25,
      },
      (_, index) => ({
        key: `${secondMoment}/photo-${25 - index}.jpg`,
        etag: "photo-v1",
      })
    )
    await saveMoment(secondMoment, photos)
    await saveMoment(firstMoment, [
      {
        key: firstPhoto,
        etag: "photo-a",
      },
    ])

    const recent = await page("grid")
    expect(keys(recent.items)).toEqual(keys(photos.slice(0, 24)))
    expect(recent.items[0]).toEqual({
      key: photos[0].key,
      moment: secondMoment,
      year: 2024,
      parts: [],
      photos: [photos[0]],
    })
    expect(recent.newerCursor).toBeNull()

    const older = await page("grid", {
      cursor: recent.olderCursor ?? "",
    })
    expect(keys(older.items)).toEqual([...keys(photos.slice(24)), firstPhoto])
    expect(older.olderCursor).toBeNull()

    const newer = await page("grid", {
      cursor: older.newerCursor ?? "",
    })
    expect(newer).toEqual(recent)
  })

  it("resolves a post anchor and uses the first saved photo for a grid moment anchor", async () => {
    const photo = `${firstMoment}/z.jpg`
    await saveMoment(firstMoment, [
      {
        key: photo,
        etag: "photo-z",
      },
      {
        key: firstPhoto,
        etag: "photo-a",
      },
    ])
    await saveMoment(secondMoment, [
      {
        key: `${secondMoment}/a.jpg`,
        etag: "photo-b",
      },
    ])

    const postAnchor = await page("posts", {
      moment: firstMoment,
      photo: firstPhoto,
    })
    expect(postAnchor.anchorKey).toBe(firstMoment)
    const gridAnchor = await page("grid", {
      moment: firstMoment,
    })
    expect(gridAnchor.anchorKey).toBe(photo)

    const anchored = await page("grid", {
      photo: firstPhoto,
    })
    expect(anchored.anchorKey).toBe(firstPhoto)
    expect(keys(anchored.items)).toEqual([`${secondMoment}/a.jpg`, photo, firstPhoto])
    expect(anchored.newerCursor).toBeNull()
    expect(anchored.olderCursor).toBeNull()
  })

  it("centers the grid on a photo anchor and links to both surrounding pages", async () => {
    const photos = Array.from(
      {
        length: 28,
      },
      (_, index) => ({
        key: `${firstMoment}/photo-${index}.jpg`,
        etag: "photo-v1",
      })
    )
    await saveMoment(firstMoment, photos)

    const photo = photos[14].key
    const centered = await page("grid", {
      photo,
    })
    expect(centered.anchorKey).toBe(photo)
    expect(keys(centered.items)).toEqual(keys(photos.slice(2, 26)))

    const newer = await page("grid", {
      cursor: centered.newerCursor ?? "",
    })
    expect(keys(newer.items)).toEqual(keys(photos.slice(0, 2)))
    expect(newer.newerCursor).toBeNull()

    const older = await page("grid", {
      cursor: centered.olderCursor ?? "",
    })
    expect(keys(older.items)).toEqual(keys(photos.slice(26)))
    expect(older.olderCursor).toBeNull()
  })

  it("excludes posts with missing or mismatched photos and returns 404 for hidden anchors", async () => {
    const emptyMoment = "20240101-000002"
    await saveMoment(emptyMoment, [])
    await saveMoment(firstMoment, [
      {
        key: firstPhoto,
        etag: "photo-a",
      },
      {
        key: `${firstMoment}/missing.jpg`,
        etag: null,
      },
    ])
    await saveMoment(secondMoment, [
      {
        key: `${secondMoment}/a.jpg`,
        etag: "photo-b",
      },
      {
        key: `${emptyMoment}/wrong.jpg`,
        etag: "photo-wrong",
      },
    ])

    expect(await page("posts")).toEqual({
      items: [],
      anchorKey: null,
      newerCursor: null,
      olderCursor: null,
    })
    expect((await page("grid")).items).toEqual([])

    const response = await requestFeed("grid", {
      photo: firstPhoto,
    })
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: "Feed anchor not found.",
    })
  })

  it.each(["posts?moment=20240101-000010", "grid?photo=20240101-000010/a.jpg"])(
    "returns 404 for a missing anchor (%s)",
    async (path) => {
      const response = await requestFeed(path)
      expect(response.status).toBe(404)
      expect(response.headers.get("Cache-Control")).toBe("no-store")
      expect(await response.json()).toEqual({
        error: "Feed anchor not found.",
      })
    }
  )

  it.each([
    "posts?moment=20240230-000000",
    `posts?photo=${firstPhoto}`,
    `grid?moment=${firstMoment}&photo=${firstPhoto}`,
    `grid?cursor=invalid&moment=${firstMoment}`,
  ])("returns 400 for invalid feed parameters (%s)", async (path) => {
    const response = await requestFeed(path)
    expect(response.status).toBe(400)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(await response.json()).toEqual({
      error: "Invalid feed request.",
    })
  })

  it.each([
    "",
    "%%%",
    btoa(JSON.stringify(["grid", "older", publishedAt, firstMoment, 0])),
    btoa(JSON.stringify(["posts", "older", "2024-02-30T12:00:00.000Z", firstMoment, 0])),
    btoa(JSON.stringify(["posts", "older", publishedAt, firstMoment, 1])),
  ])("rejects an invalid posts cursor (%s)", async (cursor) => {
    const response = await requestFeed("posts", {
      cursor,
    })
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: "Invalid cursor.",
    })
  })

  it("returns 404 for an unknown feed", async () => {
    const response = await requestFeed("unknown")
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: "Feed not found.",
    })
  })

  it("returns a no-store 503 when the database query fails", async () => {
    const prepare = vi.spyOn(database.db, "prepare").mockImplementationOnce(() => {
      throw new Error("Database unavailable.")
    })
    const logError = vi.spyOn(console, "error").mockImplementation(() => {})

    try {
      const response = await requestFeed("posts")
      expect(response.status).toBe(503)
      expect(response.headers.get("Cache-Control")).toBe("no-store")
      expect(await response.json()).toEqual({
        error: "Feed unavailable.",
      })
    } finally {
      prepare.mockRestore()
      logError.mockRestore()
    }
  })
})

describe("visiblePhoto", () => {
  it("returns the stored etag only while every photo in the moment is visible", async () => {
    const readyPhoto = {
      key: firstPhoto,
      etag: "photo-a",
    }
    await saveMoment(firstMoment, [readyPhoto])
    expect(await visiblePhoto(database.db, firstPhoto)).toEqual({
      etag: "photo-a",
    })
    expect(await visiblePhoto(database.db, `${firstMoment}/missing.jpg`)).toBeNull()

    await saveMoment(firstMoment, [
      readyPhoto,
      {
        key: `${firstMoment}/missing.jpg`,
        etag: null,
      },
    ])
    expect(await visiblePhoto(database.db, firstPhoto)).toBeNull()

    await saveMoment(firstMoment, [
      readyPhoto,
      {
        key: `${secondMoment}/wrong.jpg`,
        etag: "photo-wrong",
      },
    ])
    expect(await visiblePhoto(database.db, firstPhoto)).toBeNull()
    expect(await visiblePhoto(database.db, `${secondMoment}/wrong.jpg`)).toBeNull()
  })
})
