// @vitest-environment node

import assert from "node:assert/strict"
import {
  spawnSync,
} from "node:child_process"
import {
  fileURLToPath,
  URL,
} from "node:url"

import {
  expect,
  it,
} from "vitest"

const origin = "https://moments.example"
const token = "smoke-test-token"

const posts = "/api/moments/posts"
const grid = "/api/moments/grid"
const v2Posts = "/api/moments/v2/posts"
const v2Grid = "/api/moments/v2/grid"

const photo = {
  key: "20240101-000000/a b.jpg",
  etag: "a+b",
}
const image = "/moments/20240101-000000/a%20b.jpg?v=a%2Bb"

const noStore = {
  "cache-control": "no-store",
}
const imageHeaders = {
  ...noStore,
  "content-type": "image/jpeg",
}

type Exchange = [request: string, status: number, headers?: Record<string, string>, body?: unknown]

function runSmoke(environment: "development" | "production", apiToken: string | undefined, exchanges: Exchange[]) {
  const preload = `
    import assert from "node:assert/strict"

    const exchanges = ${JSON.stringify(exchanges)}
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init)
      const [expected, status, headers, body] = exchanges.shift() ?? []
      const url = new URL(request.url)
      const auth = request.headers.get("authorization")
      const actual = request.method + " " + url.pathname + url.search + (auth ? " " + auth : "")

      assert.equal(url.origin, ${JSON.stringify(origin)})
      assert.equal(actual, expected)
      assert.equal(request.redirect, "error")

      return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers,
      })
    }

    process.on("exit", () => assert.deepEqual(exchanges, [], "Some expected requests were not made"))
  `

  const script = fileURLToPath(new URL("./smoke.ts", import.meta.url))
  const result = spawnSync(
    process.execPath,
    ["--import", "data:text/javascript," + encodeURIComponent(preload), script, environment],
    {
      encoding: "utf8",
      env: {
        MOMENTS_API_URL: origin,
        MOMENTS_API_TOKEN: apiToken,
      },
    }
  )

  assert.ifError(result.error)

  return result
}

function feed(request: string, firstPhoto?: Partial<typeof photo>): Exchange {
  return [
    request,
    200,
    noStore,
    {
      items: firstPhoto
        ? [
            {
              photos: [firstPhoto],
            },
          ]
        : [],
    },
  ]
}

it("checks denied and authorized requests in development and checks only the first populated feed's image", () => {
  const auth = " Bearer " + token
  const result = runSmoke("development", " " + token + " ", [
    ["GET " + posts, 401],
    feed("GET " + posts + auth, photo),
    ["HEAD " + image, 401],
    ["HEAD " + image + auth, 200, imageHeaders],
    ["GET " + grid, 401],
    feed("GET " + grid + auth, photo),
    ["GET " + v2Posts, 401],
    feed("GET " + v2Posts + auth, photo),
    ["GET " + v2Grid, 401],
    feed("GET " + v2Grid + auth, photo),
  ])

  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
  expect(result.stdout.trim()).toBe("development Worker 확인 완료")
})

it("exits with an error when development allows anonymous feed access", () => {
  const result = runSmoke("development", token, [feed("GET " + posts)])

  expect(result.status).toBe(1)
  expect(result.stderr).toContain("posts 목록에 인증되지 않은 접근을 차단해야 합니다.")
})

it("exits with an error when development allows anonymous image access", () => {
  const result = runSmoke("development", token, [
    ["GET " + posts, 401],
    feed("GET " + posts + " Bearer " + token, photo),
    ["HEAD " + image, 200, imageHeaders],
  ])

  expect(result.status).toBe(1)
  expect(result.stderr).toContain("인증되지 않은 이미지 요청을 차단해야 합니다.")
})

it("checks both production API paths for each feed and uses the grid image when posts are empty", () => {
  const result = runSmoke("production", token, [
    feed("GET " + posts),
    feed("GET " + grid, photo),
    ["HEAD " + image, 200, imageHeaders],
    feed("GET " + v2Posts),
    feed("GET " + v2Grid, photo),
  ])

  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
})

it("succeeds without an image request when all feed responses are empty", () => {
  const result = runSmoke("production", undefined, [
    feed("GET " + posts),
    feed("GET " + grid),
    feed("GET " + v2Posts),
    feed("GET " + v2Grid),
  ])

  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
})

it("exits with an error when the v2 feed is missing", () => {
  const result = runSmoke("production", undefined, [feed("GET " + posts), feed("GET " + grid), ["GET " + v2Posts, 404]])

  expect(result.status).toBe(1)
  expect(result.stderr).toContain("Moments Worker 검증 실패. v2 posts 목록 응답이 필요합니다.")
})

it("fails before requesting either feed when the development token is missing", () => {
  const result = runSmoke("development", undefined, [])

  expect(result.status).toBe(1)
  expect(result.stdout).toBe("")
  expect(result.stderr.trim()).toBe("Moments Worker 검증 실패. 개발 Worker 인증 토큰이 필요합니다.")
})

it("exits with an error when the feed omits no-store", () => {
  const result = runSmoke("production", undefined, [["GET " + posts, 200]])

  expect(result.status).toBe(1)
  expect(result.stderr.trim()).toBe("Moments Worker 검증 실패. posts 목록에 no-store가 필요합니다.")
})

it.each(["key", "etag"] as const)("exits with an error when the first photo omits %s", (field) => {
  const invalidPhoto = {
    ...photo,
    [field]: undefined,
  }

  const result = runSmoke("production", undefined, [feed("GET " + posts, invalidPhoto)])

  expect(result.status).toBe(1)
  expect(result.stderr.trim()).toBe("Moments Worker 검증 실패. posts 목록의 첫 항목에 이미지 키와 ETag가 필요합니다.")
})

it("exits with an error when the original does not have an image content type", () => {
  const result = runSmoke("production", undefined, [feed("GET " + posts, photo), ["HEAD " + image, 200, noStore]])

  expect(result.status).toBe(1)
  expect(result.stderr.trim()).toBe("Moments Worker 검증 실패. 이미지 Content-Type이 필요합니다.")
})
