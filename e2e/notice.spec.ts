import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { heading, radio, submit } from "./steps";

const title = "이 안내문, 언제까지 뭘 해야 하죠?";
const cta = "연습용 안내문 보기";

for (const width of [320, 390, 768]) {
  test(`ad landing keeps the message and CTA in view at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    const response = await page.goto("/notice/?utm_source=campaign");
    expect(response?.status()).toBe(200);
    await expect(heading(page, title)).toBeVisible();
    await expect(page.getByText(/어려운 생활 안내문을 쉬운 말로/)).toContainText(/가상 안내문.*신청 기한.*준비할 것/);

    await page.evaluate(() => document.fonts.ready);
    const link = page.getByRole("link", { name: cta });
    await expect(link).toBeInViewport({ ratio: 1 });
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const photo = page.locator('img[src="/notice-campaign.jpg"]');
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1024);
    await page.screenshot({ path: info.outputPath(`landing-${width}.png`), fullPage: true });
  });
}

test("keyboard opens the practice example, keeps confirmation, and clears the entry on reload", async ({ page }) => {
  await page.clock.install();
  await page.goto("/notice/");
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations).toEqual([]);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: cta })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(heading(page, "안내문을 확인해 주세요")).toBeFocused();
  await expect(page).toHaveURL(/\/$/);
  await expect(radio(page, "생활문해 교실 신청 안내")).toBeChecked();
  await submit(page);
  await page.clock.fastForward(2600);
  await expect(heading(page, "쉽게 정리했어요")).toBeFocused();
  await page.reload();
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  await page.goBack();
  await expect(heading(page, title)).toBeVisible();
});
