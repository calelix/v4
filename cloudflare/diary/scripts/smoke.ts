import assert from "node:assert/strict"

import {
  isDiaryFeed,
} from "../feed-contract.ts"

async function main() {
  const environment = process.argv[2]
  assert(environment === "development" || environment === "production", "검증 환경이 필요합니다.")

  const origin = process.env.DIARY_API_URL
  assert(origin, "Worker 주소가 필요합니다.")
  const base = URL.parse(origin)
  assert(base?.protocol === "https:", "HTTPS Worker 주소가 필요합니다.")
  assert(base.href === base.origin + "/", "Worker 주소에는 경로와 인증 정보를 포함할 수 없습니다.")

  const token = process.env.DIARY_API_TOKEN?.trim()
  const url = new URL("/api/diary/entries", base)

  if (environment === "development") {
    assert(token, "개발 Worker 인증 토큰이 필요합니다.")
    const denied = await requestFeed(url)
    assert.equal(denied.status, 401, "인증되지 않은 접근을 차단해야 합니다.")
    await denied.body?.cancel()
  }
  const response = await requestFeed(url, environment === "development" ? token : undefined)
  assert.equal(response.status, 200, "일기 목록 응답이 필요합니다.")
  assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/, "일기 목록에 no-store가 필요합니다.")

  const body: unknown = await response.json().catch(() => undefined)
  assert(body !== undefined, "일기 피드를 JSON으로 읽지 못했습니다.")
  assert(isDiaryFeed(body), "일기 피드 응답이 올바르지 않습니다.")

  console.log(environment + " Worker 확인 완료")
}

async function requestFeed(url: URL, token?: string) {
  const response = await fetch(url, {
    headers: token
      ? {
          Authorization: "Bearer " + token,
        }
      : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)
  assert(response, "Worker에 요청하지 못했습니다.")

  return response
}

main().catch((error: unknown) => {
  const message = error instanceof assert.AssertionError ? error.message : "알 수 없는 오류."
  console.error("Diary Worker 검증 실패. " + message)
  process.exitCode = 1
})
