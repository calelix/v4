import {
  readFeed,
  visiblePhoto,
} from "./feed"
import {
  imageType,
  recordId,
} from "./paths"
import {
  syncRecord,
} from "./sync"

type WorkerEnv = (Cloudflare.DevelopmentEnv | Cloudflare.ProductionEnv) & {
  MOMENTS_API_TOKEN?: string
}

interface R2Event {
  object?: {
    key?: unknown
  }
}

export default {
  queue: handleQueue,
  fetch: handleFetch,
} satisfies ExportedHandler<WorkerEnv, R2Event>

const noStore = {
  "Cache-Control": "no-store",
}

function empty(status: number, headers?: Record<string, string>) {
  return new Response(null, {
    status,
    headers: {
      ...noStore,
      ...headers,
    },
  })
}

const encoder = new TextEncoder()

function authorized(request: Request, secret: string | undefined) {
  const header = request.headers.get("Authorization")

  if (!secret || !header?.startsWith("Bearer ")) {
    return false
  }

  const supplied = encoder.encode(header.slice(7))
  const expected = encoder.encode(secret)

  return supplied.byteLength === expected.byteLength && crypto.subtle.timingSafeEqual(supplied, expected)
}

async function handleQueue(batch: MessageBatch<R2Event>, env: WorkerEnv) {
  const byRecord = groupMessagesByRecord(batch)

  for (const [id, messages] of byRecord) {
    try {
      const issues = await syncRecord(env, id)

      if (issues.length) {
        console.warn("Moments record validation", id, issues)
      }

      for (const message of messages) {
        message.ack()
      }
    } catch (error) {
      console.error("Moments queue sync failed", id, error)

      for (const message of messages) {
        message.retry()
      }
    }
  }
}

function groupMessagesByRecord(batch: MessageBatch<R2Event>) {
  const byRecord = new Map<string, Message<R2Event>[]>()

  for (const message of batch.messages) {
    const id = recordId(message.body?.object?.key)

    if (!id) {
      message.ack()

      continue
    }

    const messages = byRecord.get(id)

    if (messages) {
      messages.push(message)
    } else {
      byRecord.set(id, [message])
    }
  }

  return byRecord
}

const imagePrefix = "/moments/"

async function handleFetch(request: Request, env: WorkerEnv) {
  if (env.ENVIRONMENT === "development") {
    if (!authorized(request, env.MOMENTS_API_TOKEN)) {
      return empty(401, {
        "WWW-Authenticate": "Bearer",
      })
    }
  } else if (env.ENVIRONMENT !== "production") {
    return empty(503)
  }

  const isHead = request.method === "HEAD"
  const isGet = request.method === "GET"

  if (!isGet && !isHead) {
    return empty(405, {
      Allow: "GET, HEAD",
    })
  }

  const url = new URL(request.url)
  const isFeedPath = url.pathname.startsWith("/api/moments/v2/")

  if (isFeedPath) {
    const response = await readFeed(env.DB, url)

    return isHead ? new Response(null, response) : response
  }

  const isImagePath = url.pathname.startsWith(imagePrefix)

  if (isImagePath) {
    return serveImage(url, isHead, env)
  }

  return empty(404)
}

async function serveImage(
  url: URL,
  isHead: boolean,
  {
    DB: db,
    BUCKET: bucket,
  }: WorkerEnv
) {
  let key: string

  try {
    key = decodeURIComponent(url.pathname.slice(imagePrefix.length))
  } catch {
    return empty(400)
  }

  const version = url.searchParams.get("v")
  const type = imageType(key)
  const hasValidImageParams = !!type && !!version

  if (!hasValidImageParams) {
    return empty(404)
  }

  try {
    const visible = await visiblePhoto(db, key)
    const isVisibleVersion = visible?.etag === version

    if (!isVisibleVersion) {
      return empty(404)
    }
  } catch (error) {
    console.error("Moments image visibility query failed", key, error)

    return empty(503)
  }

  const path = imagePrefix.slice(1) + key

  try {
    const image = isHead ? null : await bucket.get(path)
    const object = isHead ? await bucket.head(path) : image
    const isMatchingObject = object?.etag === version

    if (!isMatchingObject) {
      return empty(404)
    }

    return new Response(image?.body, {
      headers: {
        ...noStore,
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        ETag: object.httpEtag,
      },
    })
  } catch (error) {
    console.error("Moments R2 image lookup failed", key, error)

    return empty(503)
  }
}
