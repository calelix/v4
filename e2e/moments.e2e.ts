import {
  type Locator,
  expect,
  test,
} from "@playwright/test"

import {
  routeMomentImages,
} from "./fixtures/moment-images"

const gridUrl = "/moments?view=grid"
const gridWaveUrl = "/moments?view=grid&photo=20250203-120000%2Fwave.png"
const gridSunsetUrl = "/moments?view=grid&photo=20250203-120000%2Fsunset.png"
const gridTrailUrl = "/moments?view=grid&photo=20240102-120000%2Ftrail.png"
const essayWaveUrl = "/moments?moment=20250203-120000&photo=20250203-120000%2Fwave.png"
const essaySunsetUrl = "/moments?moment=20250203-120000&photo=20250203-120000%2Fsunset.png"

const waveWidth = 16
const sunsetWidth = 14

test.beforeEach(
  async ({
    page,
  }) => {
    await routeMomentImages(page)
  }
)

test("홈에서 사진첩을 열고 연도별 글과 사진을 전환한다", async ({
  page,
}) => {
  await page.goto("/")
  await page
    .getByRole("link", {
      name: "사진첩",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/moments")

  const year2025 = page.getByRole("region", {
    name: "2025",
    exact: true,
  })
  const year2024 = page.getByRole("region", {
    name: "2024",
    exact: true,
  })
  const essayButton = page.getByRole("button", {
    name: "글로 보기",
    exact: true,
  })
  const gridButton = page.getByRole("button", {
    name: "사진으로 보기",
    exact: true,
  })
  const winterSea = year2025.getByRole("button", {
    name: "겨울 바다 사진 2장",
    exact: true,
  })
  const forestTrail = year2024.getByRole("button", {
    name: "숲길 사진 1장",
    exact: true,
  })

  await expect(essayButton).toHaveAttribute("aria-pressed", "true")
  await expect(winterSea).toBeVisible()
  await expect(forestTrail).toBeVisible()

  await gridButton.click()
  await expect(page).toHaveURL(gridUrl)
  await expect(gridButton).toHaveAttribute("aria-pressed", "true")
  await expect(winterSea).toHaveCount(0)
  await expectDecodedPhoto(year2025, "사진 wave")
  await expectDecodedPhoto(year2025, "사진 sunset")
  await expectDecodedPhoto(year2024, "사진 trail")

  await essayButton.click()
  await expect(page).toHaveURL("/moments")
  await expect(essayButton).toHaveAttribute("aria-pressed", "true")
  await expect(winterSea).toBeVisible()
  await expect(forestTrail).toBeVisible()
})

test("글에서 사진을 열어 방향키로 넘기고 닫으면 강조 구절로 초점이 돌아온다", async ({
  page,
}) => {
  await page.goto("/moments")
  const winterSea = page.getByRole("button", {
    name: "겨울 바다 사진 2장",
    exact: true,
  })
  const dialog = page.getByRole("dialog")
  await winterSea.click()

  await expect(page).toHaveURL(essayWaveUrl)
  await expectDecodedPhoto(dialog, "사진 wave", waveWidth)

  await page.keyboard.press("ArrowRight")
  await expect(page).toHaveURL(essaySunsetUrl)
  await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)

  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL("/moments")
  await expect(winterSea).toBeFocused()
})

test("공유 주소로 들어가면 해당 사진이 열리고 닫으면 사진 목록이 표시된다", async ({
  page,
}) => {
  await page.goto(gridSunsetUrl)
  const dialog = page.getByRole("dialog")

  await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)
  await dialog
    .getByRole("button", {
      name: "닫기",
      exact: true,
    })
    .click()

  await expect(page).toHaveURL(gridUrl)
  await expect(dialog).toBeHidden()
  await expect(
    page.getByRole("button", {
      name: "사진 sunset 크게 보기",
      exact: true,
    })
  ).toBeVisible()
})

test("사진 목록에서 연속으로 사진을 본 뒤 브라우저 뒤로 가기로 목록을 복원한다", async ({
  page,
}) => {
  await page.goto(gridUrl)
  const wave = page.getByRole("button", {
    name: "사진 wave 크게 보기",
    exact: true,
  })
  await wave.click()

  const dialog = page.getByRole("dialog")
  await expect(page).toHaveURL(gridWaveUrl)
  await expectDecodedPhoto(dialog, "사진 wave", waveWidth)
  await dialog
    .getByRole("button", {
      name: "다음 사진",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL(gridSunsetUrl)
  await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)

  await page.goBack()
  await expect(page).toHaveURL(gridUrl)
  await expect(dialog).toBeHidden()
  await expect(
    page.getByRole("button", {
      name: "사진 sunset 크게 보기",
      exact: true,
    })
  ).toBeFocused()
})

test("사진 보기 전환에 실패하면 다시 시도해 사진을 볼 수 있다", async ({
  page,
}) => {
  await page.route(
    (url) => url.pathname === "/api/moments/grid",
    (route) =>
      route.fulfill({
        status: 503,
        json: {
          error: "Unable to load feed.",
        },
      }),
    {
      times: 1,
    }
  )
  await page.goto("/moments")
  const gridButton = page.getByRole("button", {
    name: "사진으로 보기",
    exact: true,
  })
  await gridButton.click()

  const error = page.getByText("사진을 불러오지 못했습니다.", {
    exact: true,
  })
  await expect(error).toBeVisible()
  await expect(page).toHaveURL("/moments")
  await page
    .getByRole("button", {
      name: "다시 시도",
      exact: true,
    })
    .click()

  await expect(page).toHaveURL(gridUrl)
  await expect(error).toBeHidden()
  await expect(gridButton).toHaveAttribute("aria-pressed", "true")
  await expectDecodedPhoto(page.getByRole("main"), "사진 wave")
})

test("사진 목록을 아래로 스크롤하면 이전 사진을 이어서 볼 수 있다", async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1280,
    height: 320,
  })
  let requestedOlderPhotos = false
  page.on("request", (request) => {
    if (isOlderGridRequest(new URL(request.url()))) {
      requestedOlderPhotos = true
    }
  })
  await page.goto(gridUrl)
  await expectDecodedPhoto(page.getByRole("main"), "사진 morning")
  const trail = page.getByRole("button", {
    name: "사진 trail 크게 보기",
    exact: true,
  })

  await page.mouse.move(640, 160)
  await expect(trail).toHaveCount(0)
  expect(requestedOlderPhotos).toBe(false)
  await page.mouse.wheel(0, 600)

  await expect(trail).toBeVisible()
  await expect(
    page.getByText("더 이상 사진이 없습니다.", {
      exact: true,
    })
  ).toBeVisible()
})

test("마지막 사진에서 다음 페이지를 불러오지 못하면 재시도해 다음 사진을 본다", async ({
  page,
}) => {
  await page.route(
    isOlderGridRequest,
    (route) =>
      route.fulfill({
        status: 503,
        json: {
          error: "Unable to load feed.",
        },
      }),
    {
      times: 1,
    }
  )
  await page.goto(gridSunsetUrl)
  const dialog = page.getByRole("dialog")
  await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)
  await dialog
    .getByRole("button", {
      name: "다음 사진",
      exact: true,
    })
    .click()

  const error = dialog.getByText("사진을 불러오지 못했습니다.", {
    exact: true,
  })
  await expect(error).toBeVisible()
  await expect(page).toHaveURL(gridSunsetUrl)
  await dialog
    .getByRole("button", {
      name: "다시 시도",
      exact: true,
    })
    .click()

  await expect(page).toHaveURL(gridTrailUrl)
  await expectDecodedPhoto(dialog, "사진 trail")
  await expect(error).toBeHidden()
})

test("사진 추가 로딩 중 글 보기로 바꾸면 이전 요청을 취소한다", async ({
  page,
}) => {
  await page.route(isOlderGridRequest, () => {})
  const nextPageRequest = page.waitForRequest((request) => isOlderGridRequest(new URL(request.url())))
  await page.goto(gridUrl)
  const pendingRequest = await nextPageRequest
  const cancelledRequest = page.waitForEvent("requestfailed", {
    predicate: (request) => request === pendingRequest,
    timeout: 5000,
  })

  const essayButton = page.getByRole("button", {
    name: "글로 보기",
    exact: true,
  })
  await essayButton.click()

  await cancelledRequest
  await expect(page).toHaveURL("/moments")
  await expect(essayButton).toHaveAttribute("aria-pressed", "true")
  await expect(
    page.getByRole("button", {
      name: "숲길 사진 1장",
      exact: true,
    })
  ).toBeVisible()
  await expect(
    page.getByRole("button", {
      name: "사진 trail 크게 보기",
      exact: true,
    })
  ).toHaveCount(0)
})

function isOlderGridRequest(url: URL) {
  return url.pathname === "/api/moments/grid" && url.searchParams.get("cursor") === "older"
}

async function expectDecodedPhoto(region: Locator, name: string, naturalWidth?: number) {
  const photo = region.getByRole("img", {
    name,
    exact: true,
  })
  await expect(photo).toBeVisible()
  const decodedWidth = expect.poll(() =>
    photo.evaluate((node) => (node instanceof HTMLImageElement && node.complete ? node.naturalWidth : 0))
  )

  if (naturalWidth === undefined) {
    await decodedWidth.toBeGreaterThan(0)
  } else {
    await decodedWidth.toBe(naturalWidth)
  }
}
