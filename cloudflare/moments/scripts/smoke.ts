import assert from "node:assert/strict"

interface FeedItem {
  photos?: {
    key: string
    etag: string
  }[]
}

interface FeedResponse {
  items?: FeedItem[]
}

async function main() {
  const config = getConfig()
  let checkedImage = false

  const feedRoutes = [
    ["posts", "/api/moments/posts"],
    ["grid", "/api/moments/grid"],
    ["v2 posts", "/api/moments/v2/posts"],
    ["v2 grid", "/api/moments/v2/grid"],
  ]

  for (const [view, path] of feedRoutes) {
    if (config.environment === "development") {
      const denied = await request(config.base, path)
      assert.equal(denied.status, 401, view + " 목록에 인증되지 않은 접근을 차단해야 합니다.")
      await denied.body?.cancel()
    }

    const response = await request(config.base, path, {
      headers: config.headers,
    })

    assert.equal(response.status, 200, view + " 목록 응답이 필요합니다.")
    assertNoStore(response, view + " 목록에 no-store가 필요합니다.")

    const {
      items,
    } = await response.json<FeedResponse>()
    assert(Array.isArray(items), view + " 목록의 items 배열이 필요합니다.")

    const shouldCheckImage = !checkedImage && items.length > 0

    if (shouldCheckImage) {
      await verifyImage(items[0], view, config)
      checkedImage = true
    }
  }

  console.log(config.environment + " Worker 확인 완료")
}

function getConfig() {
  const environment = process.argv[2]
  const isValidEnvironment = environment === "development" || environment === "production"
  assert(isValidEnvironment, "검증 환경이 필요합니다.")

  const origin = process.env.MOMENTS_API_URL
  assert(origin, "Worker 주소가 필요합니다.")
  const base = new URL(origin)
  assert.equal(base.protocol, "https:", "HTTPS Worker 주소가 필요합니다.")
  assert.equal(base.href, base.origin + "/", "Worker 주소에는 경로와 인증 정보를 포함할 수 없습니다.")

  const token = process.env.MOMENTS_API_TOKEN?.trim()

  if (environment === "development") {
    assert(token, "개발 Worker 인증 토큰이 필요합니다.")
  }

  const headers =
    environment === "development"
      ? {
          Authorization: "Bearer " + token,
        }
      : undefined

  return {
    environment,
    base,
    headers,
  }
}

function request(base: URL, path: string, options?: RequestInit) {
  const requestTimeoutMs = 8000

  return fetch(new URL(path, base), {
    redirect: "error",
    signal: AbortSignal.timeout(requestTimeoutMs),
    ...options,
  })
}

function assertNoStore(response: Response, message: string) {
  assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/, message)
}

async function verifyImage(item: FeedItem | undefined, view: string, config: ReturnType<typeof getConfig>) {
  const firstPhoto = item?.photos?.[0]
  const hasValidKey = typeof firstPhoto?.key === "string" && firstPhoto.key.length > 0
  const hasValidEtag = typeof firstPhoto?.etag === "string" && firstPhoto.etag.length > 0

  assert(hasValidKey && hasValidEtag, view + " 목록의 첫 항목에 이미지 키와 ETag가 필요합니다.")

  const query = new URLSearchParams({
    v: firstPhoto.etag,
  })
  const encodedKey = firstPhoto.key.split("/").map(encodeURIComponent).join("/")
  const image = `/moments/${encodedKey}?${query}`

  if (config.environment === "development") {
    const denied = await request(config.base, image, {
      method: "HEAD",
    })

    assert.equal(denied.status, 401, "인증되지 않은 이미지 요청을 차단해야 합니다.")
  }

  const original = await request(config.base, image, {
    headers: config.headers,
    method: "HEAD",
  })

  assert.equal(original.status, 200, view + " 목록의 원본 이미지 응답이 필요합니다.")
  assert.match(original.headers.get("content-type") ?? "", /^image\//, "이미지 Content-Type이 필요합니다.")
  assertNoStore(original, "원본 이미지에 no-store가 필요합니다.")
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "알 수 없는 오류."
  console.error("Moments Worker 검증 실패. " + message)
  process.exitCode = 1
})
