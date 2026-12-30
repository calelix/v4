import {
  type Locator,
  type PlaywrightWorkerOptions,
  type Route,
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

test("선택한 사진을 불러온 뒤에 다음 사진을 미리 불러온다", async ({
  page,
}) => {
  const waveUrl = "https://moments.test/moments/20250203-120000/wave.png?v=wave"
  const sunsetUrl = "https://moments.test/moments/20250203-120000/sunset.png?v=sunset"
  let releaseWave: () => void = () => {}
  const waveBlocked = new Promise<void>((resolve) => {
    releaseWave = resolve
  })
  const events: string[] = []
  page.on("request", (request) => {
    if (request.url() === waveUrl) {
      events.push("wave-request")
    }
    if (request.url() === sunsetUrl) {
      events.push("sunset-request")
    }
  })
  page.on("requestfinished", (request) => {
    if (request.url() === waveUrl) {
      events.push("wave-finished")
    }
  })
  await page.route(waveUrl, async (route) => {
    await waveBlocked
    await route.fallback()
  })

  try {
    await page.goto(essayWaveUrl, {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect.poll(() => events.includes("wave-request")).toBe(true)
    releaseWave()
    await expectDecodedPhoto(page.getByRole("dialog"), "사진 wave", waveWidth)
    await expect.poll(() => events.includes("sunset-request")).toBe(true)
    expect(events.indexOf("wave-finished")).toBeGreaterThanOrEqual(0)
    expect(events.indexOf("wave-finished")).toBeLessThan(events.indexOf("sunset-request"))
    await page
      .getByRole("button", {
        name: "다음 사진",
        exact: true,
      })
      .click()
    await expectDecodedPhoto(page.getByRole("dialog"), "사진 sunset", sunsetWidth)
  } finally {
    releaseWave()
  }
})

test("사진을 닫으면 진행 중인 이웃 사진 요청을 취소한다", async ({
  page,
}) => {
  const sunsetUrl = "https://moments.test/moments/20250203-120000/sunset.png?v=sunset"
  let releaseSunset: () => void = () => {}
  const sunsetBlocked = new Promise<void>((resolve) => {
    releaseSunset = resolve
  })
  await page.route(sunsetUrl, async (route) => {
    await sunsetBlocked
    await route.fallback()
  })
  const requestStarted = page.waitForRequest(sunsetUrl)
  const requestFailed = page.waitForEvent("requestfailed", (request) => request.url() === sunsetUrl)

  try {
    await page.goto(essayWaveUrl, {
      waitUntil: "domcontentloaded",
    })
    const dialog = page.getByRole("dialog")
    await expectDecodedPhoto(dialog, "사진 wave", waveWidth)
    await requestStarted
    await dialog
      .getByRole("button", {
        name: "닫기",
        exact: true,
      })
      .click()
    await expect(dialog).toBeHidden()
    const request = await requestFailed
    expect(request.failure()?.errorText).toBe("net::ERR_ABORTED")
  } finally {
    releaseSunset()
  }
})

test("미리 불러오는 사진을 선택하면 로딩이 끝난 뒤 표시한다", async ({
  page,
}) => {
  const sunsetUrl = "https://moments.test/moments/20250203-120000/sunset.png?v=sunset"
  let releaseSunset: () => void = () => {}
  const sunsetBlocked = new Promise<void>((resolve) => {
    releaseSunset = resolve
  })
  await page.route(sunsetUrl, async (route) => {
    await sunsetBlocked
    await route.fallback()
  })
  const requestStarted = page.waitForRequest(sunsetUrl)

  try {
    await page.goto(essayWaveUrl, {
      waitUntil: "domcontentloaded",
    })
    const dialog = page.getByRole("dialog")
    await expectDecodedPhoto(dialog, "사진 wave", waveWidth)
    await requestStarted
    await dialog
      .getByRole("button", {
        name: "다음 사진",
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(essaySunsetUrl)
    releaseSunset()
    await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)
  } finally {
    releaseSunset()
  }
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

test("스크롤한 글과 사진을 오가며 같은 순간을 확인한다", async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1280,
    height: 240,
  })
  await page.goto("/moments")
  const trailText = page.getByRole("button", {
    name: "숲길 사진 1장",
    exact: true,
  })
  await trailText.scrollIntoViewIfNeeded()
  await expect(trailText).toBeInViewport({
    ratio: 0.5,
  })

  await page
    .getByRole("button", {
      name: "사진으로 보기",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL(gridUrl)
  const trailPhoto = page.getByRole("button", {
    name: "사진 trail 크게 보기",
    exact: true,
  })
  await expect(trailPhoto).toBeInViewport({
    ratio: 0.5,
  })
  await expectDecodedPhoto(trailPhoto, "사진 trail")

  await page
    .getByRole("button", {
      name: "글로 보기",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/moments")
  await expect(trailText).toBeInViewport({
    ratio: 0.5,
  })
})

test("사진 보기 전환에 실패하면 다시 시도해 사진을 볼 수 있다", async ({
  page,
}) => {
  const replacement = Promise.withResolvers<Route>()
  await page.route(isAnchoredGridRequest, replacement.resolve, {
    times: 1,
  })
  await page.goto("/moments")
  const gridButton = page.getByRole("button", {
    name: "사진으로 보기",
    exact: true,
  })
  await gridButton.click()
  await (
    await replacement.promise
  ).fulfill({
    status: 503,
    json: {
      error: "Unable to load feed.",
    },
  })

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
  await page.goto(gridUrl)
  await expectDecodedPhoto(page.getByRole("main"), "사진 morning")
  const trail = page.getByRole("button", {
    name: "사진 trail 크게 보기",
    exact: true,
  })

  await page.mouse.move(640, 160)
  await expect(trail).toHaveCount(0)
  await page.mouse.wheel(0, 600)

  await expectDecodedPhoto(trail, "사진 trail")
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

test("사진을 더 불러오는 중 글 보기로 전환해도 글을 계속 읽을 수 있다", async ({
  page,
}) => {
  const pending = Promise.withResolvers<Route>()
  await page.route(isOlderGridRequest, pending.resolve)
  await page.goto(gridUrl)
  const delayedRoute = await pending.promise
  const delayedResponse = delayedRoute.request().response()

  const essayButton = page.getByRole("button", {
    name: "글로 보기",
    exact: true,
  })
  await essayButton.click()
  await expect(page).toHaveURL("/moments")
  await expect(essayButton).toHaveAttribute("aria-pressed", "true")
  const trail = page.getByRole("button", {
    name: "숲길 사진 1장",
    exact: true,
  })
  await expect(trail).toBeVisible()
  await delayedRoute.continue().catch((error: unknown) => {
    if (!delayedRoute.request().failure()) {
      throw error
    }
  })
  const response = await delayedResponse
  await response?.finished()
  await trail.click()
  await expect(page).toHaveURL("/moments?moment=20240102-120000&photo=20240102-120000%2Ftrail.png")
  await expectDecodedPhoto(page.getByRole("dialog"), "사진 trail")
})

test.describe("모바일 사진 탐색", () => {
  test.use({
    viewport: {
      width: 390,
      height: 844,
    },
    isMobile: true,
    hasTouch: true,
  })

  test("사진을 터치해 열고 밀어서 다음 사진을 본 뒤 목록으로 돌아간다", async ({
    page,
    browserName,
  }) => {
    await page.goto(gridUrl)
    await page
      .getByRole("button", {
        name: "사진 wave 크게 보기",
        exact: true,
      })
      .tap()

    const dialog = page.getByRole("dialog")
    await expectDecodedPhoto(dialog, "사진 wave", waveWidth)
    const image = dialog.getByRole("img", {
      name: "사진 wave",
      exact: true,
    })
    await swipeLeft(image, browserName)

    await expect(page).toHaveURL(gridSunsetUrl)
    await expectDecodedPhoto(dialog, "사진 sunset", sunsetWidth)
    await dialog
      .getByRole("button", {
        name: "닫기",
        exact: true,
      })
      .tap()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(gridUrl)
    await expect(
      page.getByRole("button", {
        name: "사진 sunset 크게 보기",
        exact: true,
      })
    ).toBeInViewport()
  })
})

async function swipeLeft(image: Locator, browserName: PlaywrightWorkerOptions["browserName"]) {
  const box = await image.boundingBox()

  if (!box) {
    throw new Error("사진 영역을 찾을 수 없습니다")
  }

  const y = box.y + box.height / 2

  if (browserName === "chromium") {
    const page = image.page()
    const session = await page.context().newCDPSession(page)

    try {
      await session.send("Input.synthesizeScrollGesture", {
        x: box.x + box.width * 0.75,
        y,
        xDistance: -box.width / 2,
        gestureSourceType: "touch",
        preventFling: true,
      })
    } finally {
      await session.detach()
    }

    return
  }

  const pointer = {
    pointerType: "touch",
    pointerId: 1,
    isPrimary: true,
    clientY: y,
  }
  await image.dispatchEvent("pointerdown", {
    ...pointer,
    clientX: box.x + box.width * 0.75,
    buttons: 1,
  })
  await image.dispatchEvent("pointermove", {
    ...pointer,
    clientX: box.x + box.width * 0.5,
    buttons: 1,
  })
  await image.dispatchEvent("pointerup", {
    ...pointer,
    clientX: box.x + box.width * 0.25,
    buttons: 0,
  })
}

function isOlderGridRequest(url: URL) {
  return url.pathname === "/api/moments/grid" && url.searchParams.get("cursor") === "older"
}

function isAnchoredGridRequest(url: URL) {
  return url.pathname === "/api/moments/grid" && url.searchParams.has("moment")
}

async function expectDecodedPhoto(region: Locator, name: string, naturalWidth?: number) {
  const photo = region.getByRole("img", {
    name,
    exact: true,
  })
  await expect(photo).toBeVisible()
  await expect
    .poll(() =>
      photo.evaluate((node) => {
        if (
          !node.checkVisibility({
            opacityProperty: true,
          })
        ) {
          return false
        }

        if (node.closest('[role="dialog"]')) {
          for (let element: Element | null = node; element; element = element.parentElement) {
            if (Number(getComputedStyle(element).opacity) !== 1) {
              return false
            }
          }
        }

        return true
      })
    )
    .toBe(true)
  const decodedWidth = expect.poll(() =>
    photo.evaluate((node) => (node instanceof HTMLImageElement && node.complete ? node.naturalWidth : 0))
  )

  if (naturalWidth === undefined) {
    await decodedWidth.toBeGreaterThan(0)
  } else {
    await decodedWidth.toBe(naturalWidth)
  }
}
