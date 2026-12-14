import { test, expect } from "@playwright/test";
import { results } from "../fixtures/expected-results.json";
import { documents } from "../fixtures/documents.json";
import { button, click, example, finish, heading, noResult, open, submit } from "./steps";

test("TC-01/03/06 presentation with real time, four answers, deadline and date hold", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await open(page, false);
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
