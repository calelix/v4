import {
  expect,
  it,
  vi,
} from "vitest"

import {
  readFeed,
} from "./feed"
import {
  createTestDatabase,
} from "./test-database"

it("preserves the legacy order and navigates a same-day page boundary", async () => {
  const {
    db,
    sqlite,
  } = createTestDatabase()

  try {
    for (let position = 0; position < 25; position++) {
      sqlite
        .prepare("INSERT INTO entries (date, position, text) VALUES (?, ?, ?)")
        .run("2024-02-29", position, String(position))
    }
    sqlite.prepare("INSERT INTO entries (date, position, text) VALUES (?, ?, ?)").run("2024-03-01", 0, "newer")
    sqlite.prepare("INSERT INTO entries (date, position, text) VALUES (?, ?, ?)").run("2024-02-28", 0, "older")
    const get = (path: string) => readFeed(db, new URL(path, "https://example.test"))
    const legacy = await get("/diary")
    expect(legacy.headers.get("cache-control")).toBe("no-store")
    const expected = [
      {
        date: "2024-03-01",
        text: "newer",
      },
      ...Array.from(
        {
          length: 25,
        },
        (_, i) => ({
          date: "2024-02-29",
          text: String(24 - i),
        })
      ),
      {
        date: "2024-02-28",
        text: "older",
      },
    ]
    expect(await legacy.json()).toEqual(expected)
    const first = await (
      await get("/api/diary/entries")
    ).json<{
      items: unknown[]
      olderCursor: string
      newerCursor: string | null
    }>()
    expect(first.items).toHaveLength(20)
    expect(first.newerCursor).toBeNull()
    const second = await (
      await get("/api/diary/entries?cursor=" + encodeURIComponent(first.olderCursor))
    ).json<{
      items: unknown[]
      olderCursor: string | null
      newerCursor: string
    }>()
    expect(second.items).toHaveLength(7)
    expect([...first.items, ...second.items]).toEqual(expected)
    expect(second.olderCursor).toBeNull()
    expect(await (await get("/api/diary/entries?cursor=" + encodeURIComponent(second.newerCursor))).json()).toEqual(
      first
    )
  } finally {
    sqlite.close()
  }
})

it.each([
  "",
  "%%%",
  btoa(JSON.stringify(["older", "2023-02-29", 0])),
  btoa(JSON.stringify(["older", "2024-02-29", -1])),
  btoa(JSON.stringify(["wrong", "2024-02-29", 0])),
  btoa(JSON.stringify(["older", "2024-02-29"])),
])("rejects invalid cursor %j", async (cursor) => {
  const {
    db,
    sqlite,
  } = createTestDatabase()

  try {
    const response = await readFeed(
      db,
      new URL("/api/diary/entries?cursor=" + encodeURIComponent(cursor), "https://example.test")
    )
    expect(response.status).toBe(400)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.json()).toEqual({
      error: "Invalid cursor.",
    })
  } finally {
    sqlite.close()
  }
})

it("returns an empty feed", async () => {
  const {
    db,
    sqlite,
  } = createTestDatabase()

  try {
    const response = await readFeed(db, new URL("https://example.test/api/diary/entries"))
    expect(await response.json()).toEqual({
      items: [],
      newerCursor: null,
      olderCursor: null,
    })
  } finally {
    sqlite.close()
  }
})

it("returns a generic no-store error when the database fails", async () => {
  const {
    db,
    sqlite,
  } = createTestDatabase()
  const prepare = vi.spyOn(db, "prepare").mockImplementation(() => {
    throw new Error("private database details.")
  })
  const log = vi.spyOn(console, "error").mockImplementation(() => {})

  try {
    const response = await readFeed(db, new URL("https://example.test/api/diary/entries"))
    expect(response.status).toBe(503)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.json()).toEqual({
      error: "Feed unavailable.",
    })
  } finally {
    prepare.mockRestore()
    log.mockRestore()
    sqlite.close()
  }
})
