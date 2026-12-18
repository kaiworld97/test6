import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1280]) {
  test("notice: read one sample directly at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(process.env.TEST_DEV === "1" ? "/notice/index.html" : "/notice/");
    const checkWidth = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    };
    const start = page.getByRole("link", { name: "연습 안내문 읽어 보기" });
    await expect(start).toBeVisible();
    await expect(page.locator("figure img")).toHaveJSProperty("naturalWidth", 1092);
    await checkWidth();
    await start.click();
    await expect(page.locator("#lesson")).toBeFocused();
    await expect(page.getByText("신분증", { exact: true }).first()).toBeVisible();
    await expect(page.locator("dl")).toContainText("2026년 12월 10일");
    await page.getByText("원문 보기", { exact: true }).click();
    await expect(page.locator("blockquote mark")).toHaveCount(2);
    await expect(page.locator("blockquote")).toBeVisible();
    await page.getByText("어려운 말 더 알아보기").click();
    await expect(page.locator("#words p").first()).toBeVisible();
    await page.getByRole("button", { name: "글자 크게" }).click();
    await expect(page.locator("#size")).toHaveAttribute("aria-pressed", "true");
    await checkWidth();
    await page.getByRole("link", { name: "다 읽었어요" }).click();
    await expect(start).toBeVisible();
    await checkWidth();
    await page.goBack();
    await expect(page.locator("#lesson")).toBeVisible();
    await expect(page.locator("blockquote")).toBeHidden();
  });
}
