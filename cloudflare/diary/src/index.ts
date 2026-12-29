import {
  readFeed,
} from "./feed"
import {
  dateFromKey,
} from "./paths"
import {
  syncRecord,
} from "./sync"

type WorkerEnv = (Cloudflare.DevelopmentEnv | Cloudflare.ProductionEnv) & {
  DIARY_API_TOKEN?: string
}
interface R2Event {
  object?: {
    key?: unknown
  }
}

export default {
  fetch: handleFetch,
  queue: handleQueue,
} satisfies ExportedHandler<WorkerEnv, R2Event>

const encoder = new TextEncoder()

function empty(status: number, headers?: Record<string, string>) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  })
}

function authorized(request: Request, secret: string | undefined) {
  const header = request.headers.get("Authorization")

  if (!secret || !header?.startsWith("Bearer ")) {
    return false
  }

  const supplied = encoder.encode(header.slice(7))
  const expected = encoder.encode(secret)

  return supplied.byteLength === expected.byteLength && crypto.subtle.timingSafeEqual(supplied, expected)
}

async function handleFetch(request: Request, env: WorkerEnv) {
  if (env.ENVIRONMENT === "development") {
    if (!authorized(request, env.DIARY_API_TOKEN)) {
      return empty(401, {
        "WWW-Authenticate": "Bearer",
      })
    }
  } else if (env.ENVIRONMENT !== "production") {
    return empty(503)
  }

  const isHead = request.method === "HEAD"

  if (request.method !== "GET" && !isHead) {
    return empty(405, {
      Allow: "GET, HEAD",
    })
  }

  const url = new URL(request.url)

  if (url.pathname !== "/diary" && url.pathname !== "/api/diary/entries") {
    return empty(404)
  }

  const response = await readFeed(env.DB, url)

  return isHead ? new Response(null, response) : response
}

async function handleQueue(batch: MessageBatch<R2Event>, env: WorkerEnv) {
  const byKey = new Map<string, Message<R2Event>[]>()

  for (const message of batch.messages) {
    const key = message.body?.object?.key

    if (typeof key !== "string" || !dateFromKey(key)) {
      message.ack()

      continue
    }

    const messages = byKey.get(key)

    if (messages) {
      messages.push(message)
    } else {
      byKey.set(key, [message])
    }
  }

  for (const [key, messages] of byKey) {
    try {
      await syncRecord(env, key)
      for (const message of messages) {
        message.ack()
      }
    } catch (error) {
      console.error("Diary queue sync failed.", key, error)
      for (const message of messages) {
        message.retry()
      }
    }
  }
}
