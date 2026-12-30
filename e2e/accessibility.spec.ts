import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { button, click, example, finish, heading, more, open, openPhoto, openText, radio, submit } from "./steps";

async function metrics(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const controls = Array.from(document.querySelectorAll<HTMLElement>("button, a, select, textarea, summary")).filter(el => el.offsetHeight > 0);
    function luminance(color: string) {
      const [r, g, b] = (color.match(/\d+/g) ?? []).slice(0, 3).map(n => {
        const v = Number(n) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const text = Array.from(document.querySelectorAll<HTMLElement>("header *, main, main *")).filter(el =>
      el.offsetHeight && Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent?.trim()));
    const ratios = text.map(el => {
      const fg = luminance(getComputedStyle(el).color);
      let bg: HTMLElement | null = el;
      while (bg && getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)") bg = bg.parentElement;
      const back = luminance(bg ? getComputedStyle(bg).backgroundColor : "rgb(255, 255, 255)");
      return (Math.max(fg, back) + .05) / (Math.min(fg, back) + .05);
    });
    return {
      width: document.documentElement.scrollWidth - innerWidth,
      clipped: [...text, ...controls].filter(el =>
        (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") ||
        el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1
      ).map(el => el.tagName + "." + el.className),
      touch: Math.min(...controls.map(el => el.offsetHeight)),
      body: Math.min(parseFloat(getComputedStyle(document.body).fontSize),
        ...Array.from(document.querySelectorAll("main p")).filter(p => (p as HTMLElement).offsetHeight > 0).map(p => parseFloat(getComputedStyle(p).fontSize))),
      ratio: Math.min(...ratios),
    };
  });
}

for (const [width, zoom] of [[320, 1], [375, 1], [390, 1], [768, 1], [640, 2]]) {
  test("TC-10 layout at " + width + "px, document zoom " + zoom * 100 + "%", async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    await page.addStyleTag({ content: "html{zoom:" + zoom + "}" });
    const values = [];
    async function measure(name: string) {
      const m = await metrics(page);
      expect(m.width, name).toBeLessThanOrEqual(0);
      expect(m.clipped, name).toEqual([]);
      expect(m.touch, name).toBeGreaterThanOrEqual(48);
      expect(m.body, name).toBeGreaterThanOrEqual(18);
      expect(m.ratio, name).toBeGreaterThanOrEqual(4.5);
      if (name === "home" || name === "result") await page.screenshot({ path: info.outputPath(name + width + ".png"), fullPage: true });
      return m;
    }

    values.push(await measure("home"));
    await example(page);
    values.push(await measure("input"));
    await submit(page);
    await expect(page.getByRole("status")).toHaveAttribute("aria-live", "polite");
    values.push(await measure("processing"));
    await page.clock.fastForward(2600);
    await expect(heading(page, "쉽게 정리했어요")).toBeFocused();
    values.push(await measure("result"));
    await more(page);
    values.push(await measure("result-more"));
    await page.getByRole("button", { name: /^기한/ }).click();
    values.push(await measure("evidence"));
    await click(page, "안내문 확인 마치기");
    values.push(await measure("finish"));
    await click(page, "처음으로 돌아가기");
    await example(page, "날짜가 분명하지 않은 안내");
    await submit(page);
    await page.clock.fastForward(2600);
    await expect(page.locator("main").getByRole("alert")).toContainText("날짜");
    values.push(await measure("hold"));
    await click(page, "공식 기관 확인 방법");
    values.push(await measure("help"));
    await finish(page);
    await example(page, "인터넷이 잠깐 끊겼을 때");
    await submit(page);
    await page.clock.fastForward(2600);
    await expect(page.locator("main").getByRole("alert")).toContainText("연결 문제 (연습)");
    values.push(await measure("retry"));
    await click(page, "다른 방법으로 확인하기");
    values.push(await measure("text"));
    await submit(page);
    values.push(await measure("error"));
    await click(page, "처음으로 돌아가기");
    await openPhoto(page);
    values.push(await measure("photo"));
    console.log(JSON.stringify({
      width, zoom, screens: values.length,
      minHeight: Math.min(...values.map(m => m.touch)), body: Math.min(...values.map(m => m.body)),
      contrast: Math.min(...values.map(m => m.ratio)).toFixed(3),
    }));
  });
}

test("TC-10 keyboard Tab, Enter, Space, focus and return", async ({ page }) => {
  await open(page);
  const press = async (...keys: string[]) => { for (const key of keys) await page.keyboard.press(key); };
  await press("Tab");
  await expect(page.getByRole("button", { name: /^사진으로 확인하기/ })).toBeFocused();
  await press("Tab", "Tab", "Enter", "Tab");
  await expect(button(page, "연습 시작하기")).toBeFocused();
  await press("Enter", "Tab");
  await expect(radio(page, "생활문해 교실 신청 안내")).toBeFocused();
  await press("Tab", "Tab");
  await expect(button(page, "이 안내문으로 확인하기")).toBeFocused();
  await press("Enter");
  await expect(page.getByRole("status")).toBeVisible();
  await page.clock.fastForward(2600);
  for (let index = 0; index < 4; index++) {
    await expect(heading(page, "쉽게 정리했어요")).toBeFocused();
    for (let i = 0; i <= index; i++) await press("Tab");
    await press("Enter");
    await expect(page.locator("mark")).toBeVisible();
    await press("Tab", "Space");
  }
  await press("Tab", "Tab", "Tab", "Tab", "Tab", "Enter");
  await expect(heading(page, "안내문 확인을 마칠까요?")).toBeFocused();
  await press("Tab", "Enter");
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
});

test("TC-10 axe WCAG A/AA checks for both presentation scenarios and E1", async ({ page }) => {
  await open(page, false);
  const audit = async () => {
    await page.evaluate(() => document.fonts.ready);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  };
  await audit();
  await example(page);
  await audit();
  await submit(page);
  await expect(heading(page, "쉽게 정리했어요")).toBeFocused();
  await audit();
  await more(page);
  await audit();
  await page.getByRole("button", { name: /^기한/ }).click();
  await audit();
  await finish(page);
  await example(page, "날짜가 분명하지 않은 안내");
  await submit(page);
  await expect(heading(page, "날짜를 확정하기 어려워요.")).toBeFocused();
  await audit();
  await click(page, "공식 기관 확인 방법");
  await audit();
  await finish(page);
  await openText(page);
  await submit(page);
  await audit();
  await click(page, "처음으로 돌아가기");
  await openPhoto(page);
  await audit();
  await click(page, "처음으로 돌아가기");
  await openPhoto(page);
  await audit();
});
