import { expect, test, type Page } from "@playwright/test";
import { button, click, example, finish, heading, submit } from "./steps";

const containerId = process.env.NEXT_PUBLIC_EASY_LIFE_GTM_ID;
test.skip(!containerId, "Run against a static export built with analytics IDs to exercise the consent flow");

async function events(page: Page) {
  return page.evaluate(() => {
    type Entry = { event?: string; page_location?: string; path_type?: string };
    const layer = (window as Window & { dataLayer?: Entry[] }).dataLayer ?? [];
    return layer.filter(entry => entry.event && !entry.event.startsWith("gtm."));
  });
}

test.beforeEach(async ({ page }) => {
  await page.route("https://www.googletagmanager.com/gtm.js?*", route => route.fulfill({
    contentType: "application/javascript",
    body: "/* GTM transport stub. The local suite checks app behavior only. */",
  }));
});

test("analytics is optional and only sends sanitized page and qualified practice events", async ({ page }) => {
  await page.clock.install();
  await page.goto("/notice/?utm_source=kakao&utm_medium=referral&utm_campaign=easy_life_mvp&private=discard-me#discard-me");
  await expect(page.locator('script[src*="googletagmanager.com/gtm.js"]')).toHaveCount(0);
  expect(await events(page)).toEqual([]);
  await click(page, "이용 통계 끄기");
  await page.reload();
  await expect(button(page, "이용 통계 끄기")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('script[src*="googletagmanager.com/gtm.js"]')).toHaveCount(0);

  await click(page, "이용 통계 허용");
  await expect(page.locator(`script[src$="id=${containerId}"]`)).toHaveCount(1);
  await expect(page).toHaveURL(/\/notice\/\?utm_source=kakao&utm_medium=referral&utm_campaign=easy_life_mvp$/);
  await expect.poll(() => events(page)).toEqual([
    expect.objectContaining({ event: "page_view", page_location: expect.stringMatching(/\/notice\/\?utm_source=kakao&utm_medium=referral&utm_campaign=easy_life_mvp$/) }),
  ]);
  await page.getByRole("link", { name: "연습용 안내문 보기" }).click();
  await expect(heading(page, "안내문을 확인해 주세요")).toBeFocused();
  await submit(page);
  await page.clock.fastForward(2600);
  await expect(heading(page, "쉽게 정리했어요")).toBeFocused();
  await page.getByRole("button", { name: /^기한/ }).click();
  await click(page, "정리한 내용으로 돌아가기");
  await page.getByRole("button", { name: /^기한/ }).click();
  await click(page, "정리한 내용으로 돌아가기");
  await finish(page);
  const measured = await events(page);
  expect(measured.map(item => item.event)).toEqual([
    "page_view", "page_view", "demo_view", "explanation_start", "explanation_view", "evidence_view", "task_complete",
  ]);
  expect(measured.at(-1)).toEqual(expect.objectContaining({ path_type: "ready" }));
  expect(JSON.stringify(measured)).not.toMatch(/discard-me|2026|requestId|attemptId|sessionId/);

  await click(page, "이용 통계 끄기");
  await example(page);
  await submit(page);
  expect(await events(page)).toEqual(measured);
  await page.reload();
  await expect(page.locator('script[src*="googletagmanager.com/gtm.js"]')).toHaveCount(0);
});

test("cancel and premature finish are excluded, safe hold with official help is counted", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await click(page, "이용 통계 허용");

  await example(page);
  await submit(page);
  await click(page, "확인 그만하기");
  await click(page, "처음으로 돌아가기");

  await example(page);
  await submit(page);
  await page.clock.fastForward(2600);
  await finish(page);

  await example(page, "날짜가 분명하지 않은 안내");
  await submit(page);
  await page.clock.fastForward(2600);
  await click(page, "공식 기관 확인 방법");
  await finish(page);

  const measured = await events(page);
  expect(measured.map(item => item.event)).toEqual([
    "page_view", "demo_view", "explanation_start", "explanation_start", "explanation_view",
    "explanation_start", "explanation_hold", "official_help_view", "task_complete",
  ]);
  expect(measured.at(-1)).toEqual(expect.objectContaining({ path_type: "hold" }));
});
