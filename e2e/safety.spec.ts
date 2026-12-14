import { expect, test } from "@playwright/test";
import { button, click, example, finish, heading, noResult, open, submit } from "./steps";

test.beforeEach(async ({ page }) => { await open(page); });
const retry = "다시 시도하기 (1회 남음)";

test("TC-04 pending never auto-approves and cancellation is terminal", async ({ page }) => {
  await example(page, "승인 대기");
  await submit(page);
  await page.clock.fastForward(2501);
  await expect(heading(page, "승인을 기다리고 있어요")).toBeFocused();
  await page.clock.fastForward(60000);
  await noResult(page);
  await click(page, "확인 그만하기");
  await expect(heading(page, "안내문 확인을 멈췄어요")).toBeFocused();
  await page.clock.fastForward(35000);
  await noResult(page);
});

test("TC-04 adapter mismatch and user report remove every answer, safe back from help", async ({ page }) => {
  for (const label of ["원문과 해설 불일치", "정상 안내문"]) {
    await example(page, label);
    await submit(page);
    await page.clock.fastForward(2600);
    if (label === "정상 안내문") {
      await page.getByRole("button", { name: /^기한/ }).click();
      await click(page, "확인이 더 필요해요");
      await click(page, "이전 화면으로 돌아가기");
      await expect(page.locator("mark")).toContainText("기한");
      await click(page, "내용이 다른 것 같아요");
    }
    await expect(heading(page, "원문과 해설이 다를 수 있어요.")).toBeFocused();
    await noResult(page);
    await expect(page.locator("mark")).toHaveCount(0);
    await page.getByText("원문 다시 확인하기").click();
    await expect(page.locator("details p")).toContainText("신청 기한은");
    await click(page, "공식 기관 확인 방법");
    await click(page, "이전 화면으로 돌아가기");
    await noResult(page);
    await finish(page);
  }
});

for (const success of [true, false]) {
  test("TC-05 one explicit retry, " + (success ? "success" : "second failure blocks further attempts"), async ({ page }) => {
    await example(page, success ? "연결 실패 후 복구" : "연결 실패 두 번");
    await submit(page);
    await page.clock.fastForward(2600);
    await noResult(page);
    await expect(page.locator("main").getByRole("alert")).toContainText("확인하지 못했어요");
    await button(page, retry).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
    await expect(page.getByRole("status")).toContainText("마지막 재시도");
    await page.clock.fastForward(2600);
    if (success) {
      await expect(heading(page, "해설 예시가 준비됐어요")).toBeFocused();
      await finish(page);
    } else {
      await expect(page.getByText(/횟수를 모두/)).toBeVisible();
      await click(page, "공식 기관 확인 방법");
      await click(page, "이전 화면으로 돌아가기");
      await click(page, "그만하기");
      await click(page, "이전 화면으로 돌아가기");
      await expect(button(page, retry)).toHaveCount(0);
      await noResult(page);
      await click(page, "다른 방법으로 확인하기");
      await expect(page.getByRole("textbox")).toHaveValue("");
      await expect(button(page, "2. 안내문 확인하기")).toBeDisabled();
    }
  });
}

test("TC-05 timeout twice, ignore each late answer", async ({ page }) => {
  await example(page, "시간 초과");
  await submit(page);
  for (let i = 0; i < 2; i++) {
    await page.clock.fastForward(28000);
    await expect(page.getByRole("status")).toBeVisible();
    await page.clock.fastForward(2500);
    await expect(page.getByText(/30초 안에/)).toBeVisible();
    await page.clock.fastForward(5000);
    await noResult(page);
    if (!i) await click(page, retry);
  }
  await expect(button(page, retry)).toHaveCount(0);
});

test("TC-06 risk blocked before processing, no links or retry", async ({ page }) => {
  await example(page, "위험 안내");
  await submit(page);
  await expect(heading(page, "여기서 확인하지 않는 것이 안전해요.")).toBeFocused();
  await noResult(page);
  await expect(button(page, retry)).toHaveCount(0);
  await expect(page.locator("a, input, textarea")).toHaveCount(0);
  await click(page, "공식 기관 확인 방법");
  await expect(page.locator("a, input, textarea")).toHaveCount(0);
  await click(page, "이전 화면으로 돌아가기");
  await finish(page);
});

test("TC-07 late response on abort cannot re-open results or replace new input", async ({ page }) => {
  await example(page, "취소 뒤 늦은 응답");
  await submit(page);
  await click(page, "확인 그만하기");
  await click(page, "새 연습용 안내문 보기");
  await page.getByLabel("연습용 예제").selectOption({ label: "모호한 날짜" });
  await page.clock.fastForward(32000);
  await noResult(page);
  await expect(button(page, "2. 안내문 확인하기")).toBeDisabled();
  await submit(page);
  await page.clock.fastForward(2501);
  await expect(heading(page, "날짜를 확정하기 어려워요.")).toBeFocused();
});

test("TC-08 expiry after 15 idle or 30 total minutes, reload clears state", async ({ page }) => {
  await example(page);
  await submit(page);
  await page.clock.fastForward(2600);
  await expect(heading(page, "해설 예시가 준비됐어요")).toBeFocused();
  await page.clock.fastForward(900000);
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  await example(page);
  for (let i = 0; i < 2; i++) {
    await page.clock.fastForward(800000);
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("연습용 예제")).toBeVisible();
  }
  await page.clock.fastForward(201000);
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  await click(page, "글자로 확인하기");
  await click(page, "예제 글자 넣기");
  await click(page, "1. 연습 자료 확인하기");
  await page.reload();
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  await click(page, "글자로 확인하기");
  await expect(page.getByRole("textbox")).toHaveValue("");
  await expect(button(page, "2. 안내문 확인하기")).toBeDisabled();
});

test("TC-08 browser back and visibility restore cannot revive private state", async ({ page }) => {
  await example(page);
  await submit(page);
  await page.clock.fastForward(2600);
  await expect(heading(page, "해설 예시가 준비됐어요")).toBeFocused();
  await page.goto("/examples/synthetic-notice.png");
  await page.goBack();
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  await noResult(page);
  await example(page);
  const clock = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(clock + 901000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
});
