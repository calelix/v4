import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  deleteRecord,
  getRecord,
  saveRecord,
  type RecordData,
} from "./records"

import {
  createTestDatabase,
} from "./test-database"

let database: ReturnType<typeof createTestDatabase>
let db: D1Database

beforeEach(() => {
  database = createTestDatabase()
  db = database.db
})

afterEach(() => {
  database.sqlite.close()
})

describe("records", () => {
  const record: RecordData = {
    publishedAt: "2024-02-29T12:00:00.000Z",
    content: "First post",
    etag: "post-v1",
    photos: [],
  }

  it("returns undefined when the record does not exist", async () => {
    expect(await getRecord(db, "missing")).toBeUndefined()
  })

  it("returns an empty photo list for a post without photos", async () => {
    await saveRecord(db, "first", record)

    expect(await getRecord(db, "first")).toEqual(record)
  })

  it("returns photos in their saved order and preserves null etags", async () => {
    const withPhotos: RecordData = {
      ...record,
      photos: [
        {
          key: "z.jpg",
          etag: null,
        },
        {
          key: "a.jpg",
          etag: "photo-v1",
        },
      ],
    }

    await saveRecord(db, "first", withPhotos)

    expect(await getRecord(db, "first")).toEqual(withPhotos)
  })

  it("replaces metadata and photos without modifying another record", async () => {
    const original: RecordData = {
      ...record,
      photos: [
        {
          key: "old.jpg",
          etag: "old-photo",
        },
      ],
    }
    const other: RecordData = {
      ...record,
      content: "Other post",
      photos: [
        {
          key: "other.jpg",
          etag: null,
        },
      ],
    }
    const updated: RecordData = {
      publishedAt: "2024-03-01T12:00:00.000Z",
      content: "Updated post",
      etag: "post-v2",
      photos: [
        {
          key: "new.jpg",
          etag: "new-photo",
        },
      ],
    }

    await saveRecord(db, "first", original)
    await saveRecord(db, "other", other)
    await saveRecord(db, "first", updated)

    expect(await getRecord(db, "first")).toEqual(updated)
    expect(await getRecord(db, "other")).toEqual(other)
    expect(database.sqlite.prepare("SELECT key FROM photos ORDER BY key").all()).toEqual([
      {
        key: "new.jpg",
      },
      {
        key: "other.jpg",
      },
    ])
  })

  it("deletes a record and its photos while leaving another record intact", async () => {
    const first: RecordData = {
      ...record,
      photos: [
        {
          key: "first.jpg",
          etag: null,
        },
      ],
    }
    const other: RecordData = {
      ...record,
      photos: [
        {
          key: "other.jpg",
          etag: "other-photo",
        },
      ],
    }

    await saveRecord(db, "first", first)
    await saveRecord(db, "other", other)
    await deleteRecord(db, "first")

    expect(await getRecord(db, "first")).toBeUndefined()
    expect(await getRecord(db, "other")).toEqual(other)
    expect(database.sqlite.prepare("SELECT key FROM photos").all()).toEqual([
      {
        key: "other.jpg",
      },
    ])
  })
})
