import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { button, click, heading, open, openPhoto, openText } from "./steps";

const note = "가상 독서 교실 모집 안내입니다.\n신청 기한은 2027년 3월 20일까지입니다.\n신청서를 제출해 주세요.";
const key = "easy-life-active-tool";

async function start(page: Page) {
  const settings = page.getByText("AI로 더 짧게 정리하기");
  await settings.click();
  await click(page, "모델 받고 AI 정리하기");
  await expect(button(page, "정리 멈추기")).toBeVisible();
}

async function fakeWorker(page: Page, stage = "loading") {
  await page.route("**/llm/worker.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `onmessage = ({data}) => {
      postMessage({type:"stage",id:data.id,stage:"${stage}",percent:75});
      postMessage({type:"error",id:data.id-1});
    };`,
  }));
}

test("direct reading uses no model, keeps the keyboard on the task, and handles iOS safely", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "iPhone Safari" }));
  const requests: string[] = [];
  page.on("request", r => { if (r.url().includes("/llm/") || r.url().includes("huggingface")) requests.push(r.url()); });
  await page.setViewportSize({ width: 320, height: 744 });
  await open(page, false);
  await openText(page);
  await page.getByRole("textbox").fill(note);
  await click(page, "쉬운 말로 정리하기");
  await expect(heading(page, "원문에서 찾은 문장 · 참고용")).toBeFocused();
  await expect(page.getByText("AI로 더 짧게 정리하기")).toHaveCount(0);
  await page.getByRole("button", { name: /^기한/ }).click();
  await expect(page.locator("mark")).toHaveText("신청 기한은 2027년 3월 20일까지입니다.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(item => item.id)).toEqual([]);
  await click(page, "큰 글씨 할 일 카드 보기");
  await expect(page.getByRole("dialog")).toContainText("참고용");
  await expect(page.getByRole("dialog")).not.toContainText("가상 날짜");
  await page.keyboard.press("Escape");
  await expect(button(page, "큰 글씨 할 일 카드 보기")).toBeFocused();
  expect(requests).toEqual([]);
});

test("stopping and editing during setup terminate the worker and keep the current draft", async ({ page }) => {
  await fakeWorker(page);
  await open(page, false);
  await openText(page);
  const input = page.getByRole("textbox");
  await input.fill(note);
  await click(page, "쉬운 말로 정리하기");
  await start(page);
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "75");
  const worker = page.workers().find(w => w.url().endsWith("/llm/worker.js"))!;
  const closed = worker.waitForEvent("close");
  await click(page, "정리 멈추기");
  await closed;
  await expect(input).toHaveValue(note);
  await expect(page.getByText(/AI 정리를 멈췄어요/)).toBeVisible();
  await start(page);
  await input.fill("가상 도서관 운영 안내입니다.");
  await expect(page.getByText("정리 멈추기")).toHaveCount(0);
  await expect(page.getByText(/3월 20일/)).toHaveCount(0);
  await expect.poll(() => page.workers().length).toBe(0);
  expect(await page.evaluate(() => ({ ...sessionStorage }))).toEqual({});
});

for (const method of ["text", "photo"] as const) {
  test("interrupted model setup returns once to an empty " + method + " input without automatic network retry", async ({ page }) => {
    await fakeWorker(page);
    await open(page, false);
    if (method === "text") {
      await openText(page);
    } else {
      await openPhoto(page);
      await page.getByRole("button", { name: /건강검진 안내문/ }).click();
      await page.getByRole("textbox").waitFor({ timeout: 30000 });
    }
    await page.getByRole("textbox").fill(note);
    await click(page, "쉬운 말로 정리하기");
    await start(page);
    const marker = await page.evaluate(k => JSON.parse(sessionStorage.getItem(k)!), key);
    expect(marker).toEqual([method, expect.any(Number)]);
    await page.reload();
    await expect(heading(page, method === "text" ? "안내문 글자로 확인하기" : "안내문 사진으로 확인하기")).toBeFocused();
    await expect(page.locator("main").getByRole("alert")).toContainText("화면이 다시 열렸어요");
    if (method === "text") await expect(page.getByRole("textbox")).toHaveValue("");
    else await expect(page.locator("main img")).toHaveCount(0);
    expect(page.workers()).toHaveLength(0);
    expect(await page.evaluate(() => ({ ...sessionStorage }))).toEqual({});
    await page.reload();
    await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
  });
}

test("30 second timeout keeps direct quotes and allows one retry", async ({ page }) => {
  await fakeWorker(page, "generating");
  await open(page);
  await openText(page);
  await page.getByRole("textbox").fill(note);
  await click(page, "쉬운 말로 정리하기");
  await start(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole("status")).toContainText("AI가 안내문을 정리");
    await page.clock.fastForward(30001);
    await expect(page.getByRole("status")).toContainText("시간이 오래 걸려");
    await expect(page.getByRole("textbox")).toHaveValue(note);
    await expect(page.getByRole("button", { name: /^기한/ })).toBeEnabled();
    if (!i) await click(page, "AI 다시 시도하기 (1회)");
  }
  await expect(page.getByText(/다시 시도하기/)).toHaveCount(0);
  expect(await page.evaluate(() => ({ ...sessionStorage }))).toEqual({});
});

test("model storage failure leaves text and original quotes in place and partial cache can be removed", async ({ page }) => {
  await page.route("**/llm/worker.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `onmessage = async ({data}) => {
      const cache = await caches.open("easy-life-qwen-v1");
      await cache.put("/llm/test.onnx?block=0", new Response("fixture"));
      postMessage({type:"error", id:data.id, storage:true});
    };`,
  }));
  await open(page, false);
  await openText(page);
  await page.getByRole("textbox").fill(note);
  await click(page, "쉬운 말로 정리하기");
  await page.getByText("AI로 더 짧게 정리하기").click();
  await click(page, "모델 받고 AI 정리하기");
  await expect(page.getByRole("status")).toContainText("저장할 공간이 부족해요");
  await expect(page.getByRole("textbox")).toHaveValue(note);
  await click(page, "저장된 AI 모델 지우기");
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([]);
  await page.getByRole("button", { name: /^기한/ }).click();
  await expect(page.locator("mark")).toContainText("3월 20일");
});

if (process.env.EASY_LIFE_REAL_LLM === "1") {
  test("real Qwen cold start, reload, cache reuse and removal with synthetic text", async ({ page }) => {
    test.setTimeout(410000);
    let downloads = 0;
    const sample = "가상 문화센터의 어린이 독서 교실 모집 안내입니다.\n참여 대상은 8세 이상입니다.\n신청 기한은 2027년 3월 20일까지입니다.\n도서관에 신청서를 제출해 주세요.";
    page.on("response", response => {
      if (Number(response.headers()["content-length"]) > 500_000_000) downloads++;
    });
    await open(page, false);
    for (const warm of [false, true]) {
      if (warm) {
        await page.reload();
        await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
      }
      await openText(page);
      const editor = page.getByRole("textbox");
      await editor.fill(sample);
      await click(page, "쉬운 말로 정리하기");
      await page.getByText("AI로 더 짧게 정리하기").click();
      const startTime = Date.now();
      await click(page, warm ? "AI 정리 시작하기" : "모델 받고 AI 정리하기");
      await expect(heading(page, "AI 정리 · 참고용")).toBeVisible({ timeout: warm ? 60000 : 335000 });
      expect(await editor.inputValue() === sample).toBe(true);
      expect(downloads).toBe(1);
      await page.getByRole("button", { name: /원문에서 보기/ }).first().click();
      const evidence = await page.locator("mark").innerText();
      expect(evidence.length >= 2 && sample.includes(evidence)).toBe(true);
      console.log({ warm, downloads, durationMs: Date.now() - startTime });
    }
    await click(page, "저장된 AI 모델 지우기");
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([]);
  });
}
