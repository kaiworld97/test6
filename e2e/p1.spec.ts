import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { button, click, heading, open, openPhoto, openPracticeMenu, openText } from "./steps";

test("P1 text size toggle cycles 3 levels without horizontal overflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await open(page, false);
  const toggle = page.getByRole("button", { name: /크기 바꾸기/ });
  const fontSize = () => page.locator("main p").first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const normal = await fontSize();
  expect(normal).toBeGreaterThanOrEqual(18);
  await toggle.click();
  await expect(toggle).toContainText("크게");
  const large = await fontSize();
  expect(large).toBeGreaterThan(normal);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await toggle.click();
  await expect(toggle).toContainText("아주 크게");
  const xlarge = await fontSize();
  expect(xlarge).toBeGreaterThan(large);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await toggle.click();
  await expect(toggle).toContainText("보통");
});

test("P1 9-notice self-find quiz, glossary, action card, and memory-only progress", async ({ page }) => {
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "생활 안내문 9종 스스로 찾기");
  await expect(heading(page, "생활 안내문 스스로 찾기")).toBeFocused();
  await expect(page.getByRole("status")).toContainText("9개 중 0개 완료");
  await expect(page.getByRole("button", { name: /연습하기$/ })).toHaveCount(9);

  await page.getByRole("button", { name: /가상 재산세 납부 안내/ }).click();
  await expect(heading(page, "가상 재산세 납부 안내")).toBeFocused();

  await button(page, "연체료").click();
  await expect(page.getByRole("region", { name: "연체료 뜻" })).toContainText("추가로 붙는 돈");

  await page.getByRole("button", { name: /기한 경과 시 연체료/ }).click();
  await expect(page.getByText("다시 한 번 찾아볼까요?")).toBeVisible();

  await page.getByRole("button", { name: /납부 기한은 2027년 7월 31일까지입니다/ }).click();
  await expect(page.getByText(/정답이에요/)).toBeVisible();
  await click(page, "전체 정리와 할 일 카드 보기");

  await page.getByRole("button", { name: /^기한 2027년/ }).click();
  await expect(page.locator("mark")).toHaveText("납부 기한은 2027년 7월 31일까지입니다.");

  await click(page, "큰 글씨 할 일 카드 보기");
  const dialog = page.getByRole("dialog", { name: "할 일 카드" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("2027년 7월 31일까지");
  await expect(dialog).toContainText("가상 날짜");
  await expect(dialog).toContainText("저장되지 않아요");
  await click(page, "카드 닫기");
  await expect(dialog).toHaveCount(0);

  await click(page, "다른 안내문 연습하기");
  await expect(page.getByRole("status")).toContainText("9개 중 1개 완료");
  await click(page, "처음으로 돌아가기");
  await expect(page.getByRole("status")).toContainText("안내문 1/9");

  const storage = await page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
  expect(storage).toEqual({ local: {}, session: {} });
  await page.reload();
  await expect(page.getByText(/안내문 1\/9/)).toHaveCount(0);
});

test("P1 scam-spotting drill compares pairs safely without links or real contacts", async ({ page }) => {
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "사기 안내 구별 연습");
  await expect(heading(page, "사기 안내 구별 연습")).toBeFocused();
  await expect(page.getByRole("status")).toContainText("4개 중 0개 완료");

  await page.getByRole("button", { name: /지원금 안내 구별하기/ }).click();
  await expect(page.locator("main a")).toHaveCount(0);
  await click(page, "안내 A가 의심스러워요");
  await expect(page.getByText("다른 안내문을 다시 살펴보세요.")).toBeVisible();

  await click(page, "안내 B가 의심스러워요");
  await expect(page.getByText(/잘 찾았어요/)).toBeVisible();
  await click(page, "계좌 정보와 인증 정보를 보내라고 재촉해요");
  await expect(page.getByRole("region", { name: "안전 안내 해설" })).toContainText("정확하게 구별했어요");

  await click(page, "다른 사기 구별 연습하기");
  await expect(page.getByRole("status")).toContainText("4개 중 1개 완료");
  await click(page, "처음으로 돌아가기");
  await expect(page.getByRole("status")).toContainText("사기 구별 1/4");
});

test("P1 PulipTTS lazy-loads same-origin ONNX/WASM and synthesizes locally without caches or external requests", async ({ page }) => {
  const external: string[] = [];
  const ttsRequests: string[] = [];
  page.on("request", req => {
    const url = new URL(req.url());
    if (url.origin !== "http://127.0.0.1:4173" && url.protocol !== "blob:") external.push(req.url());
    if (url.pathname.startsWith("/tts/")) ttsRequests.push(url.pathname);
  });
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "생활 안내문 9종 스스로 찾기");
  await page.getByRole("button", { name: /가상 건강검진 안내/ }).click();
  expect(ttsRequests).toEqual([]);

  await click(page, "안내문 소리로 듣기");
  await expect(button(page, "읽기 멈추기")).toBeVisible({ timeout: 30000 });
  expect(external).toEqual([]);
  expect(ttsRequests).toEqual(expect.arrayContaining([
    "/tts/worker.js",
    "/tts/model.int8.onnx.gz",
    "/tts/korean-g2p.js",
    "/tts/ort.wasm.min.mjs",
  ]));
  const caches = await page.evaluate(async () => await window.caches.keys());
  expect(caches).toEqual([]);

  await click(page, "읽기 멈추기");
  await expect(button(page, "안내문 소리로 듣기")).toBeVisible();
});

test("P1 opt-in local LLM blocks risky text before download and enforces quote verification on results", async ({ page }) => {
  const llmRequests: string[] = [];
  await page.route("**/llm/worker.js", async route => {
    llmRequests.push(route.request().url());
    await route.fulfill({
      contentType: "application/javascript",
      body: `
        onmessage = ({ data }) => {
          if (data.type !== "analyze") return;
          if (data.text.includes("550101")) {
            postMessage({ type: "error", id: data.id, message: "PII leaked to worker" });
            return;
          }
          postMessage({ type: "stage", id: data.id, stage: "generating" });
          postMessage({
            type: "result",
            id: data.id,
            raw: JSON.stringify({
              purpose: { text: "무료 건강검진 안내", evidence: "무료 건강검진을 안내합니다." },
              audience: { text: "65세 이상 주민", evidence: "65세 이상 주민께" },
              deadline: { text: "2027년 9월 9일까지", evidence: "2027년 8월 30일까지입니다." },
              action: { text: "신분증을 챙겨 보건소 방문", evidence: "신분증을 챙겨 보건소에 방문해 주세요." },
            }),
          });
        };
      `,
    });
  });

  await open(page, false);
  await openText(page);
  await page.getByRole("textbox").fill("지원금 지급을 위해 계좌 정보와 인증 번호를 오늘 보내 주세요.");
  await click(page, "쉬운 말로 정리하기");
  await expect(page.getByText("여기서 확인하지 않는 것이 안전해요.")).toBeVisible();
  expect(llmRequests).toEqual([]);

  await page.getByRole("textbox").fill("가상 보건소에서 65세 이상 주민께 무료 건강검진을 안내합니다. 주민번호 550101-1234567 참고. 기한은 2027년 8월 30일까지입니다. 신분증을 챙겨 보건소에 방문해 주세요.");
  await click(page, "쉬운 말로 정리하기");
  expect(llmRequests).toEqual([]);
  await page.getByText("AI로 더 짧게 정리하기").click();
  await click(page, "모델 받고 AI 정리하기");
  await expect(page.getByText("AI 정리 · 참고용")).toBeVisible();
  expect(llmRequests).toHaveLength(1);
  await expect(page.getByText(/개인정보로 보이는 숫자 1곳은 자동으로 가렸어요/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^기한.*원문에서 직접 확인해 주세요/ })).toBeDisabled();
  await page.getByRole("button", { name: /^목적.*무료 건강검진 안내/ }).click();
  await expect(page.locator("mark")).toHaveText("무료 건강검진을 안내합니다.");
});

test("P1 on-device PP-OCR reads uploaded photo and 1-tap sample notices locally without external requests", async ({ page }) => {
  const external: string[] = [];
  const ocrRequests: string[] = [];
  page.on("request", req => {
    const url = new URL(req.url());
    if (url.origin !== "http://127.0.0.1:4173" && url.protocol !== "blob:") external.push(req.url());
    if (url.pathname.startsWith("/ocr/")) ocrRequests.push(url.pathname);
  });
  await open(page, false);
  await openPhoto(page);
  expect(ocrRequests).toEqual([]);

  // 1-tap sample notice auto-runs PP-OCR immediately
  await page.getByRole("button", { name: /건강검진 안내문/ }).click();
  const textbox = page.getByLabel(/사진에서 읽은 글자/);
  await expect(textbox).toBeVisible({ timeout: 30000 });
  const healthText = await textbox.inputValue();
  expect(healthText).toContain("건강검진");
  expect(healthText).toContain("2027년 12월 20일");

  // 1-tap scam sample OCR -> instant 0MB risk block
  await page.getByRole("button", { name: /사기 의심 문자/ }).click();
  await expect.poll(() => textbox.inputValue(), { timeout: 30000 }).toContain("계좌 정보");
  await click(page, "쉬운 말로 정리하기");
  await expect(page.getByText("여기서 확인하지 않는 것이 안전해요.")).toBeVisible();

  // Manual file upload path also works
  const buffer = Buffer.concat([readFileSync("assets/synthetic-notice.png"), Buffer.from(" ")]);
  await page.getByLabel("앨범에서 사진 고르기").setInputFiles({ name: "notice.png", mimeType: "image/png", buffer });
  await click(page, "사진 속 글자 읽어 주기");
  await expect.poll(() => textbox.inputValue(), { timeout: 30000 }).toContain("생활문해");

  expect(external).toEqual([]);
  expect(ocrRequests).toEqual(expect.arrayContaining(["/ocr/worker.js", "/ocr/det.onnx", "/ocr/rec.onnx", "/ocr/dict.txt"]));
  const caches = await page.evaluate(async () => await window.caches.keys());
  expect(caches).toEqual([]);
  await expect(button(page, "읽은 글자 소리로 듣기")).toBeVisible();
});

test("P1 fallback hides TTS button when Worker is unavailable and only cloud voice exists", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "Worker", { configurable: true, value: undefined });
    const cloudOnly = [{ lang: "ko-KR", localService: false, default: true, name: "Cloud Ko", voiceURI: "cloud" }];
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => cloudOnly,
        speak: () => { throw new Error("Cloud voice must never be spoken"); },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
  });
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "생활 안내문 9종 스스로 찾기");
  await page.getByRole("button", { name: /가상 건강검진 안내/ }).click();
  await expect(page.getByRole("button", { name: /소리로 듣기/ })).toHaveCount(0);
});

test("P1 fallback speaks via localService Korean voice when Worker is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    const localVoice = { lang: "ko-KR", localService: true, default: true, name: "Local Ko", voiceURI: "local" };
    Object.defineProperty(window, "Worker", { configurable: true, value: undefined });
    Object.assign(window, {
      __spoken: spoken,
      SpeechSynthesisUtterance: class {
        text: string;
        voice?: { localService?: boolean };
        lang = "";
        rate = 1;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(text: string) { this.text = text; }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [localVoice],
        speak: (u: { text: string; voice?: { localService?: boolean } }) => {
          if (!u.voice?.localService) throw new Error("Non-local voice used");
          spoken.push(u.text);
        },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
  });
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "생활 안내문 9종 스스로 찾기");
  await page.getByRole("button", { name: /가상 건강검진 안내/ }).click();
  await click(page, "안내문 소리로 듣기");
  const spoken = await page.evaluate(() => (window as Window & { __spoken?: string[] }).__spoken ?? []);
  expect(spoken.length).toBe(1);
  expect(spoken[0]).toContain("건강검진");
});

test("P1 axe WCAG 2.2 AA audit on coach quiz, action card, and scam drill", async ({ page }) => {
  const audit = async () => {
    await page.evaluate(() => document.fonts.ready);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  };
  await open(page, false);
  await openPracticeMenu(page);
  await click(page, "생활 안내문 9종 스스로 찾기");
  await audit();
  await page.getByRole("button", { name: /가상 병원 외래 예약 안내/ }).click();
  await audit();
  await click(page, "어려워요 · 바로 정리 보기");
  await audit();
  await click(page, "큰 글씨 할 일 카드 보기");
  await audit();
  await click(page, "카드 닫기");
  await click(page, "처음으로 돌아가기");
  await openPracticeMenu(page);
  await click(page, "사기 안내 구별 연습");
  await audit();
  await page.getByRole("button", { name: /택배 문자 구별하기/ }).click();
  await audit();
});
