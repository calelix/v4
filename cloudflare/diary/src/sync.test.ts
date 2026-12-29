import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  syncRecord,
} from "./sync"
import {
  createTestDatabase,
} from "./test-database"

const key = "2026/12/30.md"
const yesterdayKey = "2026/12/29.md"

let database: ReturnType<typeof createTestDatabase>

beforeEach(() => {
  database = createTestDatabase()
})

afterEach(() => {
  database.sqlite.close()
})

function setup() {
  const files = new Map<
    string,
    {
      version: string
      text: () => Promise<string>
    }
  >()
  let version = 0
  const get = vi.fn(async (path: string) => files.get(path) ?? null)
  const head = vi.fn(async (path: string) => files.get(path) ?? null)
  const env = {
    BUCKET: {
      get,
      head,
    } as unknown as R2Bucket,
    DB: database.db,
  }

  function setFile(path: string, source: string | null) {
    if (source === null) {
      files.delete(path)

      return
    }

    files.set(path, {
      version: String(++version),
      text: async () => source,
    })
  }

  return {
    env,
    get,
    head,
    setFile,
  }
}

function entries() {
  return database.sqlite.prepare("SELECT date, position, text FROM entries ORDER BY date, position").all()
}

describe("diary record sync", () => {
  it("stores only published lines in source order and preserves duplicate text on repeated delivery", async () => {
    const {
      env,
      setFile,
    } = setup()
    setFile(key, "- [x] A walk\n- [ ] Private draft\n- [X] A friend's note\n- [x] A walk")

    await syncRecord(env, key)
    await syncRecord(env, key)

    expect(entries()).toEqual([
      {
        date: "2026-12-30",
        position: 0,
        text: "A walk",
      },
      {
        date: "2026-12-30",
        position: 1,
        text: "A friend's note",
      },
      {
        date: "2026-12-30",
        position: 2,
        text: "A walk",
      },
    ])
  })

  it("replaces the affected day's entries without altering another day", async () => {
    const {
      env,
      setFile,
    } = setup()
    setFile(yesterdayKey, "- [x] Yesterday")
    setFile(key, "- [x] Earlier\n- [x] Today")
    await syncRecord(env, yesterdayKey)
    await syncRecord(env, key)

    setFile(key, "- [ ] Earlier\n- [x] Today edited")
    await syncRecord(env, key)

    expect(entries()).toEqual([
      {
        date: "2026-12-29",
        position: 0,
        text: "Yesterday",
      },
      {
        date: "2026-12-30",
        position: 0,
        text: "Today edited",
      },
    ])
  })

  it.each([
    ["made private", "- [ ] Previously published"],
    ["deleted", null],
  ])("clears entries when a day is %s", async (_action, source) => {
    const {
      env,
      setFile,
    } = setup()
    setFile(key, "- [x] Previously published")
    await syncRecord(env, key)

    setFile(key, source)
    await syncRecord(env, key)

    expect(entries()).toEqual([])
  })

  it("preserves the previous day's entries if writing the replacement fails", async () => {
    const {
      env,
      setFile,
    } = setup()
    setFile(key, "- [x] Earlier")
    await syncRecord(env, key)

    database.sqlite.exec(`
      CREATE TRIGGER fail_insert BEFORE INSERT ON entries
      WHEN NEW.text = 'Rejected'
      BEGIN SELECT RAISE(ABORT, 'Write failed.'); END
    `)
    setFile(key, "- [x] Revised\n- [x] Rejected")

    await expect(syncRecord(env, key)).rejects.toThrow("Write failed.")
    expect(entries()).toEqual([
      {
        date: "2026-12-30",
        position: 0,
        text: "Earlier",
      },
    ])
  })

  it("skips publishing a snapshot whose source is replaced while reading the body", async () => {
    const {
      env,
      get,
      setFile,
    } = setup()
    database.sqlite.exec(`
      CREATE TRIGGER reject_stale BEFORE INSERT ON entries
      WHEN NEW.text = 'Now private'
      BEGIN SELECT RAISE(ABORT, 'Stale publication.'); END
    `)
    get.mockResolvedValueOnce({
      version: "original",
      text: async () => {
        setFile(key, "- [ ] Now private\n- [x] Still public")

        return "- [x] Now private"
      },
    })

    await syncRecord(env, key)

    expect(entries()).toEqual([
      {
        date: "2026-12-30",
        position: 0,
        text: "Still public",
      },
    ])
  })

  it("updates the projection when the source is replaced during the write", async () => {
    const {
      env,
      setFile,
    } = setup()
    setFile(key, "- [x] About to become private")
    const batch = database.db.batch.bind(database.db)
    vi.spyOn(database.db, "batch").mockImplementationOnce(async (statements) => {
      const result = await batch(statements)

      setFile(key, "- [ ] About to become private\n- [x] Still public")

      return result
    })

    await syncRecord(env, key)

    expect(entries()).toEqual([
      {
        date: "2026-12-30",
        position: 0,
        text: "Still public",
      },
    ])
  })

  it("hides unverified entries if the post-write check fails and restores latest entries on redelivery", async () => {
    const {
      env,
      get,
      head,
      setFile,
    } = setup()
    setFile(yesterdayKey, "- [x] Yesterday")
    await syncRecord(env, yesterdayKey)
    setFile(key, "- [x] First snapshot")
    head.mockResolvedValueOnce(await get(key)).mockRejectedValueOnce(new Error("R2 check failed."))

    await expect(syncRecord(env, key)).rejects.toThrow("R2 check failed.")
    expect(entries()).toEqual([
      {
        date: "2026-12-29",
        position: 0,
        text: "Yesterday",
      },
    ])

    setFile(key, "- [ ] First snapshot\n- [x] After redelivery")
    await syncRecord(env, key)
    expect(entries()).toEqual([
      {
        date: "2026-12-29",
        position: 0,
        text: "Yesterday",
      },
      {
        date: "2026-12-30",
        position: 0,
        text: "After redelivery",
      },
    ])
  })

  it("preserves a newer sync when an older sync's post-write check fails", async () => {
    const {
      env,
      get,
      head,
      setFile,
    } = setup()
    setFile(key, "- [x] Older")
    head.mockResolvedValueOnce(await get(key)).mockImplementationOnce(async () => {
      setFile(key, "- [x] Newer\n- [x] Newer")
      await syncRecord(env, key)
      throw new Error("R2 check failed.")
    })

    await expect(syncRecord(env, key)).rejects.toThrow("R2 check failed.")
    expect(entries()).toEqual([
      {
        date: "2026-12-30",
        position: 0,
        text: "Newer",
      },
      {
        date: "2026-12-30",
        position: 1,
        text: "Newer",
      },
    ])
  })

  it("fails with no unverified entries if the source repeatedly changes during writes", async () => {
    const {
      env,
      setFile,
    } = setup()
    setFile(key, "- [x] Moving target")
    const batch = database.db.batch.bind(database.db)
    vi.spyOn(database.db, "batch").mockImplementation(async (statements) => {
      const result = await batch(statements)

      setFile(key, "- [x] Newer")

      return result
    })

    await expect(syncRecord(env, key)).rejects.toThrow("Diary source changed repeatedly during sync.")
    expect(entries()).toEqual([])
  })

  it("rejects invalid calendar keys before accessing R2", async () => {
    const {
      env,
      get,
    } = setup()

    await expect(syncRecord(env, "2026/02/30.md")).rejects.toThrow("Invalid Diary record key.")
    expect(get).not.toHaveBeenCalled()
  })
})
