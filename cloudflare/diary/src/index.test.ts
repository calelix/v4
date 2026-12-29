import {
  timingSafeEqual,
} from "node:crypto"

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import worker from "./index"
import {
  readFeed,
} from "./feed"
import {
  syncRecord,
} from "./sync"

vi.mock("./feed", () => ({
  readFeed: vi.fn(
    async () =>
      new Response("feed", {
        headers: {
          "Cache-Control": "no-store",
        },
      })
  ),
}))
vi.mock("./sync", () => ({
  syncRecord: vi.fn(async () => {}),
}))

const env = {
  ENVIRONMENT: "production",
  DB: {} as D1Database,
  BUCKET: {} as R2Bucket,
} as const

function request(
  path = "/diary",
  method = "GET",
  environment: Parameters<typeof worker.fetch>[1] = env,
  headers?: HeadersInit
) {
  return worker.fetch(
    new Request(`https://example.com${path}`, {
      method,
      headers,
    }),
    environment
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("diary worker", () => {
  it("routes both feed paths and strips the HEAD body", async () => {
    expect(await (await request()).text()).toBe("feed")
    const response = await request("/api/diary/entries?cursor=next", "HEAD")
    expect(response.status).toBe(200)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.text()).toBe("")
    expect(vi.mocked(readFeed).mock.lastCall?.[1].searchParams.get("cursor")).toBe("next")
  })

  it("fails closed for development and unknown environments", async () => {
    vi.stubGlobal("crypto", {
      subtle: {
        timingSafeEqual,
      },
    })
    const development: Parameters<typeof worker.fetch>[1] = {
      ...env,
      ENVIRONMENT: "development",
      DIARY_API_TOKEN: "secret",
    }
    expect(
      (
        await request("/diary", "GET", {
          ...development,
          DIARY_API_TOKEN: undefined,
        })
      ).status
    ).toBe(401)
    expect((await request("/diary", "GET", development)).status).toBe(401)
    expect(
      (
        await request("/diary", "GET", development, {
          Authorization: "Bearer differ",
        })
      ).status
    ).toBe(401)
    expect(
      (
        await request("/diary", "GET", development, {
          Authorization: "Bearer secret",
        })
      ).status
    ).toBe(200)
    expect(
      (
        await request("/diary", "GET", {
          ...env,
          ENVIRONMENT: "unknown",
        } as unknown as Parameters<typeof worker.fetch>[1])
      ).status
    ).toBe(503)
  })

  it("returns method and path errors", async () => {
    const response = await request("/diary", "POST")
    expect(response.status).toBe(405)
    expect(response.headers.get("allow")).toBe("GET, HEAD")
    expect((await request("/missing")).status).toBe(404)
  })

  it("groups valid queue keys, acknowledges invalid events, and retries failed keys", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(syncRecord).mockReset().mockRejectedValueOnce(new Error("failed.")).mockResolvedValueOnce(undefined)
    const message = (key: unknown) => ({
      body: {
        object: {
          key,
        },
      },
      ack: vi.fn(),
      retry: vi.fn(),
    })
    const first = message("2026/12/29.md")
    const duplicate = message("2026/12/29.md")
    const invalid = message("2026/02/30.md")
    const success = message("2026/12/30.md")
    await worker.queue(
      {
        messages: [first, duplicate, invalid, success],
      } as unknown as MessageBatch<{
        object: {
          key: unknown
        }
      }>,
      env
    )
    expect(syncRecord).toHaveBeenCalledTimes(2)
    expect(first.retry).toHaveBeenCalledOnce()
    expect(duplicate.retry).toHaveBeenCalledOnce()
    expect(invalid.ack).toHaveBeenCalledOnce()
    expect(success.ack).toHaveBeenCalledOnce()
  })
})
