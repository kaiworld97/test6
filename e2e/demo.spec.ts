import { test, expect } from "@playwright/test";
import { results } from "../fixtures/expected-results.json";
import { documents } from "../fixtures/documents.json";
import { button, click, example, finish, heading, noResult, open, submit } from "./steps";

test("practice error shortcut resets consent, three stages and one recovery", async ({ page }) => {
  await open(page);
  await example(page);
  await click(page, "1. 연습 자료 확인하기");
  await click(page, "연결 오류 체험하기");
  await expect(page.getByLabel("연습용 예제")).toHaveValue("TRANSIENT_FAILURE");
  await submit(page);
  const progressing = page.getByRole("status");
  await expect(progressing).toContainText("1/3 입력 확인 중");
  await page.clock.runFor(820);
  await expect(progressing).toContainText("2/3 원문 대조 중");
  await page.clock.runFor(810);
  await expect(progressing).toContainText("3/3 확인 내용 정리 중");
  await noResult(page);
  await page.clock.fastForward(1000);
  await click(page, "다시 시도하기 (1회 남음)");
  await expect(progressing).toContainText("마지막 재시도 · 1/3");
  await page.clock.fastForward(2600);
  const summary = page.getByRole("region", { name: "세 줄 요약" });
  await expect(summary.locator("p")).toHaveText(["65세 이상 지역 주민", "2026년 12월 10일까지", "신분증을 가지고 주민센터에 방문"]);
});

test("copy only generic questions, clear toast and offer manual fallback", async ({ page }) => {
  await page.addInitScript(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (value: string) => { copied = value; }, readText: async () => copied },
    });
  });
  await open(page);
  await example(page);
  await submit(page);
  await page.clock.fastForward(2600);
  await click(page, "기관에 물어볼 질문 복사하기");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "누가 대상인가요?\n정확한 마감일은 언제인가요?\n무엇을 준비하고 어디로 가야 하나요?");
  await expect(page.getByRole("status")).toHaveText("질문 3개를 복사했어요.");
  await page.clock.fastForward(2000);
  await expect(page.getByRole("status")).toBeEmpty();
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: undefined }); });
  await click(page, "기관에 물어볼 질문 복사하기");
  const fallback = page.getByRole("main").getByRole("alert");
  await expect(fallback).toContainText("정확한 마감일은 언제인가요?");
  await finish(page);
  await expect(fallback).toHaveCount(0);
});

test("TC-01/03/06 presentation with real time, four answers, deadline and date hold", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await open(page, false);
  const practiceLabel = page.getByRole("banner").getByText("연습용", { exact: true });
  await expect(practiceLabel).toBeVisible();
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath(name + ".png"), fullPage: true });
  };
  console.log("Browser", page.context().browser()?.version());
  await capture("home");
  await example(page);
  await capture("input");
  await expect(button(page, "2. 안내문 확인하기")).toBeDisabled();
  await click(page, "1. 연습 자료 확인하기");
  const start = Date.now();
  await click(page, "2. 안내문 확인하기");
  await expect(heading(page, "안내문을 확인하고 있어요")).toBeFocused({ timeout: 1000 });
  const duration = Date.now() - start;
  console.log("Processing visible after", duration, "ms");
  expect(duration).toBeLessThanOrEqual(1000);
  await noResult(page);
  await capture("processing");
  await expect(heading(page, "해설 예시가 준비됐어요")).toBeFocused();
  await expect(practiceLabel).toBeVisible();
  await capture("ready");
  for (const [key, value] of Object.entries(results["SYN-01"].fields)) {
    await page.getByRole("button").filter({ hasText: value.text }).click();
    await expect(heading(page, "원문을 확인해 보세요")).toBeFocused();
    await expect(page.locator("mark")).toHaveText(value.evidence);
    await expect(page.locator("section p")).toHaveText(documents[0].source.replaceAll("\n", " "));
    if (key === "deadline") await capture("deadline");
    await click(page, "해설로 돌아가기");
  }
  await click(page, "안내문 확인 마치기");
  await click(page, "이전 화면으로 돌아가기");
  await expect(heading(page, "해설 예시가 준비됐어요")).toBeFocused();
  await finish(page);
  await example(page, "모호한 날짜");
  await submit(page);
  await expect(heading(page, "날짜를 확정하기 어려워요.")).toBeFocused();
  await noResult(page);
  await expect(page.locator("main")).not.toContainText(/\d+월|\d{4}/);
  await capture("date");
  await click(page, "공식 기관 확인 방법");
  await expect(page.getByText("정확한 마감일은 언제인가요?")).toBeVisible();
  await expect(page.locator("a")).toHaveCount(0);
  await capture("help");
  await finish(page);
  expect(errors).toEqual([]);
});
