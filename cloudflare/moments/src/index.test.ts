import {
  timingSafeEqual,
} from "node:crypto"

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
import worker from "./index"
import {
  syncRecord,
} from "./sync"

vi.mock("./feed", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./feed")>()),
  readFeed: vi.fn(),
  visiblePhoto: vi.fn(),
}))

vi.mock("./sync", () => ({
  syncRecord: vi.fn(),
}))

const firstMoment = "20240101-000000"
const secondMoment = "20240101-000001"
const photoKey = `${firstMoment}/first photo.jpg`
const imagePath = `/moments/${firstMoment}/first%20photo.jpg`
const version = "photo-v1"
const versionedImage = `${imagePath}?v=${version}`

type ImageMetadata = Pick<R2Object, "etag" | "httpEtag">

interface ImageObject extends ImageMetadata {
  body?: ReadableStream | null
}

function setup(environment: "production" | "development" = "production") {
  const get = vi.fn<(key: string) => Promise<ImageObject | null>>()
  const head = vi.fn<(key: string) => Promise<ImageMetadata | null>>()
  const env = {
    ENVIRONMENT: environment,
    DB: {} as D1Database,
    BUCKET: {
      get,
      head,
    } as unknown as R2Bucket,
  }

  function request(path: string, method = "GET") {
    return worker.fetch(
      new Request(`https://example.com${path}`, {
        method,
      }),
      env
    )
  }

  return {
    env,
    get,
    head,
    request,
  }
}

function queueMessage(key?: unknown) {
  return {
    body:
      key === undefined
        ? {}
        : {
            object: {
              key,
            },
          },
    ack: vi.fn(),
    retry: vi.fn(),
  }
}

function batch(...messages: ReturnType<typeof queueMessage>[]) {
  return {
    messages,
  } as unknown as Parameters<typeof worker.queue>[0]
}

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("worker.fetch routing", () => {
  it("requires bearer authorization in development", async () => {
    const response = await setup("development").request("/api/moments/posts")

    expect(response.status).toBe(401)
    expect(response.headers.get("WWW-Authenticate")).toBe("Bearer")
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(readFeed).not.toHaveBeenCalled()
  })

  it.each([
    ["matching", "sample-token-a", 200],
    ["nonmatching", "sample-token-b", 401],
  ])("handles a %s bearer token in development", async (_case, token, status) => {
    if (typeof crypto === "undefined" || typeof crypto.subtle?.timingSafeEqual !== "function") {
      vi.stubGlobal("crypto", {
        subtle: {
          timingSafeEqual,
        },
      })
    }

    const env = setup("development").env
    const request = new Request("https://example.com/api/moments/posts", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    vi.mocked(readFeed).mockResolvedValue(new Response())

    const response = await worker.fetch(request, {
      ...env,
      MOMENTS_API_TOKEN: "sample-token-a",
    })

    expect(response.status).toBe(status)
    expect(readFeed).toHaveBeenCalledTimes(status === 200 ? 1 : 0)
  })

  it("returns a no-store 503 in an unsupported environment", async () => {
    const response = await setup("preview" as Cloudflare.ProductionEnv["ENVIRONMENT"]).request("/api/moments/posts")

    expect(response.status).toBe(503)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(readFeed).not.toHaveBeenCalled()
  })

  it("rejects unsupported methods in production", async () => {
    const response = await setup().request("/api/moments/posts", "POST")

    expect(response.status).toBe(405)
    expect(response.headers.get("Allow")).toBe("GET, HEAD")
    expect(readFeed).not.toHaveBeenCalled()
  })

  it.each([
    "/api/moments/v1/posts",
    "/api/moments/v1/grid",
    "/api/moments/unknown",
    "/api/moments/v2/unknown",
    "/api/moments/posts/extra",
    "/api/moments/v2/grid/extra",
  ])("returns 404 without accessing feed or image data for %s", async (path) => {
    vi.mocked(readFeed).mockResolvedValue(new Response())
    const response = await setup().request(path)

    expect(response.status).toBe(404)
    expect(readFeed).not.toHaveBeenCalled()
    expect(visiblePhoto).not.toHaveBeenCalled()
  })

  it.each([
    ["GET", "/api/moments/posts"],
    ["GET", "/api/moments/v2/posts"],
    ["HEAD", "/api/moments/grid"],
    ["HEAD", "/api/moments/v2/grid"],
  ])("preserves feed status and headers for %s %s", async (method, feedPath) => {
    const context = setup()
    const path = feedPath + "?cursor=invalid"
    const payload = {
      error: "Invalid cursor.",
    }

    vi.mocked(readFeed).mockResolvedValue(
      Response.json(payload, {
        status: 400,
        headers: {
          "Cache-Control": "no-store",
        },
      })
    )

    const response = await context.request(path, method)

    expect(readFeed).toHaveBeenCalledWith(context.env.DB, new URL(`https://example.com${path}`))
    expect(response.status).toBe(400)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(response.headers.get("Content-Type")).toBe("application/json")

    if (method === "HEAD") {
      expect(response.body).toBeNull()
    } else {
      expect(await response.json()).toEqual(payload)
    }
  })
})

describe("worker.fetch images", () => {
  it.each([
    [`/moments/${firstMoment}/%ZZ.jpg?v=${version}`, 400],
    [`/moments/${firstMoment}/index.md?v=${version}`, 404],
    [imagePath, 404],
  ])("rejects %s before checking storage", async (path, status) => {
    const context = setup()

    const response = await context.request(path)

    expect(response.status).toBe(status)
    expect(visiblePhoto).not.toHaveBeenCalled()
    expect(context.get).not.toHaveBeenCalled()
    expect(context.head).not.toHaveBeenCalled()
  })

  it.each([null, "photo-v2"])("returns 404 before accessing R2 when the stored etag is %s", async (etag) => {
    const context = setup()

    vi.mocked(visiblePhoto).mockResolvedValue(
      etag === null
        ? null
        : {
            etag,
          }
    )

    const response = await context.request(versionedImage)

    expect(response.status).toBe(404)
    expect(context.get).not.toHaveBeenCalled()
    expect(context.head).not.toHaveBeenCalled()
  })

  it("returns 503 without accessing R2 when the visibility query fails", async () => {
    const context = setup()

    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(visiblePhoto).mockRejectedValue(new Error("Database unavailable."))

    const response = await context.request(versionedImage)

    expect(response.status).toBe(503)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(context.get).not.toHaveBeenCalled()
    expect(context.head).not.toHaveBeenCalled()
  })

  it.each([null, "photo-v2"])("returns 404 when the R2 etag is %s", async (etag) => {
    const context = setup()

    vi.mocked(visiblePhoto).mockResolvedValue({
      etag: version,
    })
    context.get.mockResolvedValue(
      etag === null
        ? null
        : {
            etag,
            httpEtag: `"${etag}"`,
          }
    )

    const response = await context.request(versionedImage)

    expect(response.status).toBe(404)
    expect(response.body).toBeNull()
  })

  it("returns a no-store 503 when the R2 lookup fails", async () => {
    const context = setup()

    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(visiblePhoto).mockResolvedValue({
      etag: version,
    })
    context.get.mockRejectedValue(new Error("R2 unavailable."))

    const response = await context.request(versionedImage)

    expect(response.status).toBe(503)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(response.body).toBeNull()
  })

  it.each(["GET", "HEAD"])("serves a visible versioned image for %s", async (method) => {
    const context = setup()
    const metadata = {
      etag: version,
      httpEtag: `"${version}"`,
    }

    vi.mocked(visiblePhoto).mockResolvedValue({
      etag: version,
    })
    context.get.mockResolvedValue({
      ...metadata,
      body: new Response("photo bytes").body,
    })
    context.head.mockResolvedValue(metadata)

    const response = await context.request(versionedImage, method)

    expect(visiblePhoto).toHaveBeenCalledWith(context.env.DB, photoKey)
    expect(response.status).toBe(200)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(response.headers.get("Content-Type")).toBe("image/jpeg")
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff")
    expect(response.headers.get("ETag")).toBe(metadata.httpEtag)

    if (method === "HEAD") {
      expect(context.head).toHaveBeenCalledWith(`moments/${photoKey}`)
      expect(context.get).not.toHaveBeenCalled()
      expect(response.body).toBeNull()
    } else {
      expect(context.get).toHaveBeenCalledWith(`moments/${photoKey}`)
      expect(context.head).not.toHaveBeenCalled()
      expect(await response.text()).toBe("photo bytes")
    }
  })
})

describe("worker.queue", () => {
  it("acknowledges ignored events and syncs valid events once per moment", async () => {
    const env = setup().env
    const ignored = queueMessage(`other/${firstMoment}/index.md`)
    const missingKey = queueMessage()
    const index = queueMessage(`moments/${firstMoment}/index.md`)
    const photo = queueMessage(`moments/${photoKey}`)
    const messages = [ignored, missingKey, index, photo]

    vi.mocked(syncRecord).mockResolvedValue([])

    await worker.queue(batch(...messages), env)

    expect(syncRecord).toHaveBeenCalledExactlyOnceWith(env, firstMoment)

    for (const message of messages) {
      expect(message.ack).toHaveBeenCalledTimes(1)
      expect(message.retry).not.toHaveBeenCalled()
    }
  })

  it("retries a failed moment and acknowledges another moment with validation issues", async () => {
    const env = setup().env
    const failed = [queueMessage(`moments/${firstMoment}/index.md`), queueMessage(`moments/${photoKey}`)]
    const successful = queueMessage(`moments/${secondMoment}/index.md`)

    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.mocked(syncRecord).mockImplementation(async (_env, id) => {
      if (id === firstMoment) {
        throw new Error("R2 unavailable.")
      }

      return ["missing-image"]
    })

    await worker.queue(batch(failed[0], successful, failed[1]), env)

    expect(syncRecord).toHaveBeenCalledTimes(2)
    expect(syncRecord).toHaveBeenCalledWith(env, firstMoment)
    expect(syncRecord).toHaveBeenCalledWith(env, secondMoment)

    for (const message of failed) {
      expect(message.retry).toHaveBeenCalledTimes(1)
      expect(message.ack).not.toHaveBeenCalled()
    }
    expect(successful.ack).toHaveBeenCalledTimes(1)
    expect(successful.retry).not.toHaveBeenCalled()
  })
})
