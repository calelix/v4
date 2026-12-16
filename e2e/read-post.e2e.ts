import { expect, test } from "@playwright/test"

test("홈에서 최근 글을 열어 본문을 읽는다", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "서재" }).click()
  await expect(page).toHaveURL("/blog")

  const recentPosts = page.getByRole("region", { name: "최근 글" })
  const post = recentPosts.getByRole("link").first()
  const title = post.locator("span").first()
  await expect(title).not.toBeEmpty()
  const postTitle = await title.innerText()

  await post.click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(postTitle)
  const article = page.getByRole("article")
  await expect(article).toBeVisible()
  await expect
    .poll(async () => {
      const text = await article.innerText()
      const hasImage = await article
        .locator("img:visible")
        .evaluateAll((images) => images.some((image) => image instanceof HTMLImageElement && image.naturalWidth > 0))
      return /\S/.test(text) || hasImage
    })
    .toBe(true)
})
