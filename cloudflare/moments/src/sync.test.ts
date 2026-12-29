import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  deleteRecord,
  getRecord,
  saveRecord,
  type RecordData,
} from "./records"
import {
  syncRecord,
} from "./sync"

vi.mock("./records", () => ({
  deleteRecord: vi.fn(),
  getRecord: vi.fn(),
  saveRecord: vi.fn(),
}))

const id = "20240229-123456"
const indexPath = `moments/${id}/index.md`
const source = "---\npublishedAt: 2024-02-29T12:34:56Z\n---\nHello [photos](b.jpg,a.png)"
const photo = (name: string, etag: string | null) => ({
  key: `${id}/${name}`,
  etag,
})
const saved: RecordData = {
  publishedAt: "2024-02-29T12:34:56.000Z",
  content: JSON.stringify({
    parts: [
      {
        text: "Hello ",
      },
      {
        text: "photos",
        files: [`${id}/b.jpg`, `${id}/a.png`],
      },
    ],
  }),
  etag: "markdown-etag",
  photos: [photo("b.jpg", "b-etag"), photo("a.png", "a-etag")],
}

type ObjectInfo = {
  version: string
  etag: string
  size: number
}

function object(version: string, etag: string, size = 1): ObjectInfo {
  return {
    version,
    etag,
    size,
  }
}

function setup(markdown: string | null = source) {
  const objects = new Map<string, ObjectInfo>([
    [indexPath, object("index-v1", "markdown-etag")],
    [`moments/${id}/b.jpg`, object("b-v1", "b-etag")],
    [`moments/${id}/a.png`, object("a-v1", "a-etag")],
  ])

  if (markdown === null) {
    objects.delete(indexPath)
  }
  const get = vi.fn(async () =>
    markdown === null
      ? null
      : {
          ...objects.get(indexPath),
          text: async () => markdown,
        }
  )
  const head = vi.fn(async (path: string) => objects.get(path) ?? null)
  const db = {} as D1Database
  const env = {
    BUCKET: {
      get,
      head,
    } as unknown as R2Bucket,
    DB: db,
  }

  return {
    env,
    db,
    get,
    head,
    objects,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("syncRecord", () => {
  it("rejects an invalid id before accessing storage", async () => {
    const {
      env,
      get,
    } = setup()

    await expect(syncRecord(env, "invalid")).rejects.toThrow("Invalid Moments record ID.")
    expect(get).not.toHaveBeenCalled()
    expect(getRecord).not.toHaveBeenCalled()
  })

  it.each([false, true])("handles a missing markdown file with saved record: %s", async (hasSaved) => {
    const {
      env,
      db,
    } = setup(null)
    vi.mocked(getRecord).mockResolvedValue(hasSaved ? saved : undefined)

    expect(await syncRecord(env, id)).toEqual([])
    expect(deleteRecord).toHaveBeenCalledTimes(hasSaved ? 1 : 0)
    if (hasSaved) {
      expect(deleteRecord).toHaveBeenCalledWith(db, id)
    }
    expect(saveRecord).not.toHaveBeenCalled()
  })

  it("saves serialized parts and photos in markdown order", async () => {
    const {
      env,
      db,
    } = setup()

    expect(await syncRecord(env, id)).toEqual([])
    expect(saveRecord).toHaveBeenCalledWith(db, id, saved)
  })

  it("skips writes when the record and photo etags are unchanged", async () => {
    const {
      env,
    } = setup()
    vi.mocked(getRecord).mockResolvedValue(saved)

    expect(await syncRecord(env, id)).toEqual([])
    expect(saveRecord).not.toHaveBeenCalled()
    expect(deleteRecord).not.toHaveBeenCalled()
  })

  it.each([false, true])("preserves saved data for invalid markdown when saved: %s", async (hasSaved) => {
    const {
      env,
    } = setup("invalid markdown")
    vi.mocked(getRecord).mockResolvedValue(hasSaved ? saved : undefined)

    expect(await syncRecord(env, id)).toEqual(["invalid-markdown"])
    expect(saveRecord).not.toHaveBeenCalled()
    expect(deleteRecord).not.toHaveBeenCalled()
  })

  it("preserves saved metadata and refreshes photos when markdown is invalid", async () => {
    const {
      env,
      db,
      objects,
    } = setup("invalid markdown")
    objects.set(`moments/${id}/b.jpg`, object("b-v2", "new-b"))
    vi.mocked(getRecord).mockResolvedValue(saved)

    expect(await syncRecord(env, id)).toEqual(["invalid-markdown"])
    expect(saveRecord).toHaveBeenCalledWith(db, id, {
      ...saved,
      photos: [photo("b.jpg", "new-b"), photo("a.png", "a-etag")],
    })
  })

  it("reports missing and empty images once and refreshes overlapping saved photos", async () => {
    const {
      env,
      db,
      head,
      objects,
    } = setup()
    objects.delete(`moments/${id}/b.jpg`)
    objects.set(`moments/${id}/a.png`, object("a-v2", "empty", 0))
    const old: RecordData = {
      ...saved,
      publishedAt: "2020-01-01T00:00:00.000Z",
      content: "old content",
      etag: "old markdown",
      photos: [photo("b.jpg", "old-b"), photo("a.png", "old-a"), photo("c.jpg", "old-c")],
    }
    vi.mocked(getRecord).mockResolvedValue(old)

    expect(await syncRecord(env, id)).toEqual(["missing-image", "invalid-image"])
    expect(saveRecord).toHaveBeenCalledWith(db, id, {
      ...old,
      photos: [photo("b.jpg", null), photo("a.png", null), photo("c.jpg", null)],
    })
    expect(head.mock.calls.filter(([path]) => path === `moments/${id}/b.jpg`)).toHaveLength(2)
    expect(head.mock.calls.filter(([path]) => path === `moments/${id}/a.png`)).toHaveLength(2)
    expect(head.mock.calls.filter(([path]) => path === `moments/${id}/c.jpg`)).toHaveLength(2)
  })

  it.each([false, true])("retries changed versions and handles repeated changes: %s", async (repeated) => {
    const {
      env,
      objects,
    } = setup()
    let writes = 0
    vi.mocked(saveRecord).mockImplementation(async (_db, _id, record) => {
      vi.mocked(getRecord).mockResolvedValue(record)
      writes++
      if (repeated || writes === 1) {
        objects.set(indexPath, object(`index-v${writes + 1}`, `markdown-etag-${writes + 1}`))
      }
    })

    if (repeated) {
      await expect(syncRecord(env, id)).rejects.toThrow(`R2 objects changed repeatedly while syncing ${id}.`)
      expect(saveRecord).toHaveBeenCalledTimes(3)
      expect(vi.mocked(saveRecord).mock.lastCall?.[2].etag).toBe("markdown-etag-3")
    } else {
      expect(await syncRecord(env, id)).toEqual([])
      expect(saveRecord).toHaveBeenCalledTimes(2)
      expect(vi.mocked(saveRecord).mock.lastCall?.[2].etag).toBe("markdown-etag-2")
    }
  })
})
