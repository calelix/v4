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

function runSmoke(environment: string, status: number, headers: Record<string, string>, body: unknown) {
  const preload = `
    import assert from "node:assert/strict"
    let requests = 0
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init)
      assert.equal(request.url, "https://diary.example/api/diary/entries")
      assert.equal(request.method, "GET")
      assert.equal(request.redirect, "error")
      requests++
      if (process.argv[2] === "development" && requests === 1) {
        assert.equal(request.headers.get("authorization"), null)
        return new Response(null, { status: 401 })
      }
      assert.equal(request.headers.get("authorization"), process.argv[2] === "development" ? "Bearer test-token" : null)
      return new Response(JSON.stringify({ items: ${JSON.stringify(body)}, newerCursor: null, olderCursor: null }), {
        status: ${status},
        headers: ${JSON.stringify(headers)},
      })
    }
  `
  const script = fileURLToPath(new URL("./smoke.ts", import.meta.url))
  const result = spawnSync(
    process.execPath,
    ["--import", "data:text/javascript," + encodeURIComponent(preload), script, environment],
    {
      encoding: "utf8",
      env: {
        DIARY_API_URL: "https://diary.example",
        DIARY_API_TOKEN: "test-token",
      },
    }
  )
  assert.ifError(result.error)

  return result
}

it.each([
  ["development", []],
  [
    "production",
    [
      {
        date: "2024-02-29",
        text: "Example",
      },
    ],
  ],
])("accepts a valid %s response", (environment, body) => {
  const result = runSmoke(
    environment,
    200,
    {
      "cache-control": "no-store",
    },
    body
  )

  expect(result.status).toBe(0)
  expect(result.stderr).toBe("")
  expect(result.stdout.trim()).toBe(environment + " Worker 확인 완료")
})

it.each([
  [
    404,
    {
      "cache-control": "no-store",
    },
    [],
    "일기 목록 응답이 필요합니다.",
  ],
  [200, {}, [], "일기 목록에 no-store가 필요합니다."],
  [
    200,
    {
      "cache-control": "no-store",
    },
    [
      {
        date: "2025-02-30",
        text: "Example",
      },
    ],
    "일기 피드 응답이 올바르지 않습니다.",
  ],
  [
    200,
    {
      "cache-control": "no-store",
    },
    {},
    "일기 피드 응답이 올바르지 않습니다.",
  ],
  [
    200,
    {
      "cache-control": "no-store",
    },
    [
      {
        date: "2024-02-29",
        text: 1,
      },
    ],
    "일기 피드 응답이 올바르지 않습니다.",
  ],
])("rejects an invalid response", (status, headers, body, message) => {
  const result = runSmoke("production", status, headers, body)

  expect(result.status).toBe(1)
  expect(result.stderr).toContain(message)
})
