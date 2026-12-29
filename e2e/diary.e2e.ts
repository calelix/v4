import {
  expect,
  test,
} from "@playwright/test"

test("홈에서 일기를 열고 연도별 기록과 같은 날짜의 순서를 확인한다", async ({
  page,
}) => {
  await page.goto("/")
  await page
    .getByRole("link", {
      name: "일기장",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/diary")

  await expect(
    page.getByRole("heading", {
      level: 2,
    })
  ).toHaveText(["2026", "2025"])
  const entries = page.getByRole("main").locator("time")
  await expect(entries).toHaveCount(20)
  await expect(entries.nth(0)).toHaveText("1월 3일")
  await expect(entries.nth(1)).toHaveText("1월 3일")
  const main = page.getByRole("main")
  await expect(main).toContainText(/창가에 놓인 귤을 나누어 먹었다\.[\s\S]*눈이 그친 골목을 천천히 걸었다\./)
  await expect(
    main.getByText(
      "오래된 책을 펼쳐 읽다가 잊고 있던 문장을 다시 만났다. 창밖으로는 조용히 비가 내렸고 따뜻한 차가 식을 때까지 그 자리에 앉아 있었다."
    )
  ).toBeVisible()
})

test("스크롤하면 이전 기록이 연도별로 이어지고 주소와 기존 기록이 유지된다", async ({
  page,
}) => {
  await page.goto("/diary")
  const main = page.getByRole("main")
  await main.getByText("한 해를 돌아보며 적은 가상의 기록 18").scrollIntoViewIfNeeded()

  await expect(main.getByText("연말을 앞두고 책상을 정리했다.")).toBeVisible()
  await expect(main.getByText("한 해의 마지막 저녁에 따뜻한 국을 끓였다.")).toBeVisible()
  await expect(main.getByText("창가에 놓인 귤을 나누어 먹었다.")).toBeAttached()
  await expect(
    main.getByRole("heading", {
      level: 2,
    })
  ).toHaveText(["2026", "2025", "2024"])
  await expect(main.locator("time")).toHaveCount(23)
  await expect(page).toHaveURL("/diary")
  await expect(main.getByText("더 이상 기록이 없습니다.")).toBeVisible()
  await main
    .getByRole("button", {
      name: "맨 위로",
    })
    .click()
  await expect(main.getByText("창가에 놓인 귤을 나누어 먹었다.")).toBeInViewport()
})

test("이전 기록을 불러오지 못하면 기존 기록을 유지하고 다시 시도한다", async ({
  page,
}) => {
  let releaseRequest: () => void = () => {}
  const pendingRequest = new Promise<void>((resolve) => {
    releaseRequest = resolve
  })
  await page.route(
    (url) => url.pathname === "/api/diary/entries" && url.searchParams.has("cursor"),
    async (route) => {
      await pendingRequest
      await route.fulfill({
        status: 503,
      })
    },
    {
      times: 1,
    }
  )
  await page.goto("/diary")
  const main = page.getByRole("main")
  await main.getByText("한 해를 돌아보며 적은 가상의 기록 18").scrollIntoViewIfNeeded()
  await expect(
    main.getByText("불러오는 중", {
      exact: true,
    })
  ).toBeVisible()
  releaseRequest()

  await expect(
    main.getByRole("button", {
      name: "다시 시도",
    })
  ).toBeVisible()
  await expect(main.getByText("창가에 놓인 귤을 나누어 먹었다.")).toBeAttached()
  await expect(page).toHaveURL("/diary")
  await main
    .getByRole("button", {
      name: "다시 시도",
    })
    .click()
  await expect(main.getByText("한 해의 마지막 저녁에 따뜻한 국을 끓였다.")).toBeVisible()
  await expect(main.locator("time")).toHaveCount(23)
  await expect(page).toHaveURL("/diary")
})

test("이전 기록 커서로 직접 접근한 뒤 최근 기록으로 돌아간다", async ({
  page,
}) => {
  const cursor = Buffer.from(JSON.stringify(["older", "2025-12-14", 0])).toString("base64")
  await page.goto(`/diary?cursor=${encodeURIComponent(cursor)}`)
  await expect(page.getByText("연말을 앞두고 책상을 정리했다.")).toBeVisible()
  await expect(page.getByText("한 해의 마지막 저녁에 따뜻한 국을 끓였다.")).toBeVisible()
  await expect(page.getByText("창가에 놓인 귤을 나누어 먹었다.")).toHaveCount(0)
  await page
    .getByRole("link", {
      name: "최근 기록",
    })
    .click()
  await expect(page).toHaveURL("/diary")
  await expect(page.getByText("창가에 놓인 귤을 나누어 먹었다.")).toBeVisible()
})

test("잘못된 커서로 일기를 불러오지 못하면 오류를 표시한다", async ({
  page,
}) => {
  await page.goto("/diary?cursor=invalid")
  await expect(
    page.getByText("일기를 불러오지 못했습니다.", {
      exact: true,
    })
  ).toBeVisible()
})

test("기록이 없는 유효한 커서에서 최근 기록으로 돌아간다", async ({
  page,
}) => {
  const cursor = Buffer.from(JSON.stringify(["older", "2000-01-01", 0])).toString("base64")
  await page.goto(`/diary?cursor=${encodeURIComponent(cursor)}`)
  await expect(
    page.getByText("해당 페이지에 기록이 없습니다.", {
      exact: true,
    })
  ).toBeVisible()
  await page
    .getByRole("link", {
      name: "최근 기록",
    })
    .click()
  await expect(page).toHaveURL("/diary")
  await expect(page.getByText("창가에 놓인 귤을 나누어 먹었다.")).toBeVisible()
})
