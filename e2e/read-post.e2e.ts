import {
  expect,
  test,
} from "@playwright/test"

const recentTitle = "종이 상자 접기"
const recentBody = "두꺼운 종이를 접어 작은 상자를 만들었어요."
const categoryTitle = "저녁 산책"
const categoryBody = "저녁을 먹고 동네를 한 바퀴 걸었어요."
const draftTitle = "주말 장보기"

test.beforeEach(
  async ({
    page,
  }) => {
    await page.route("https://giscus.app/**", (route) => route.abort())
    await page.goto("/")
    await page
      .getByRole("link", {
        name: "서재",
        exact: true,
      })
      .click()
    await expect(page).toHaveURL("/blog")
  }
)

test("최근 글을 열면 해당 글의 제목과 본문이 표시된다", async ({
  page,
}) => {
  const recent = page.getByRole("region", {
    name: "최근 글",
    exact: true,
  })
  await expect(
    recent.getByRole("heading", {
      name: recentTitle,
      level: 3,
      exact: true,
    })
  ).toBeVisible()
  await expect(
    recent.getByRole("link", {
      name: draftTitle,
    })
  ).toHaveCount(0)
  await recent
    .getByRole("link")
    .filter({
      has: page.getByRole("heading", {
        name: recentTitle,
        level: 3,
        exact: true,
      }),
    })
    .click()
  await expect(page).toHaveURL("/blog/building/fixture-build")
  const main = page.getByRole("main")
  await expect(
    main.getByRole("heading", {
      name: recentTitle,
      level: 1,
      exact: true,
    })
  ).toBeVisible()
  const article = main.getByRole("article")
  await expect(article).toHaveCount(1)
  await expect(
    article.getByText(recentBody, {
      exact: true,
    })
  ).toBeVisible()
  await expect(
    article.getByText(categoryBody, {
      exact: true,
    })
  ).toHaveCount(0)
})

test("카테고리에서 공개 글을 읽고 비공개 글은 표시하지 않는다", async ({
  page,
}) => {
  await page
    .getByRole("link", {
      name: "생각하기",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/blog/thinking")
  const posts = page.getByRole("main").getByRole("list")
  await expect(
    posts.getByRole("link", {
      name: categoryTitle,
      exact: true,
    })
  ).toBeVisible()
  await expect(
    posts.getByRole("link", {
      name: draftTitle,
      exact: true,
    })
  ).toHaveCount(0)
  await posts
    .getByRole("link", {
      name: categoryTitle,
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/blog/thinking/fixture-think")
  const main = page.getByRole("main")
  await expect(
    main.getByRole("heading", {
      name: categoryTitle,
      level: 1,
      exact: true,
    })
  ).toBeVisible()
  const article = main.getByRole("article")
  await expect(article).toHaveCount(1)
  await expect(
    article.getByText(categoryBody, {
      exact: true,
    })
  ).toBeVisible()
  await expect(
    article.getByText(recentBody, {
      exact: true,
    })
  ).toHaveCount(0)
})

test("공개 글이 없는 카테고리에 빈 상태가 표시된다", async ({
  page,
}) => {
  await page
    .getByRole("link", {
      name: "열람하기",
      exact: true,
    })
    .click()
  await expect(page).toHaveURL("/blog/reading")
  const main = page.getByRole("main")
  await expect(
    main.getByRole("heading", {
      name: "열람하기",
      level: 1,
      exact: true,
    })
  ).toBeVisible()
  await expect(
    main.getByText("아직 공개된 글이 없습니다.", {
      exact: true,
    })
  ).toBeVisible()
  await expect(main.getByRole("list")).toHaveCount(0)
})
