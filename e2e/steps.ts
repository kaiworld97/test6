import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
export const click = (page: Page, name: string) => button(page, name).click();
export const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
export const examples = (page: Page) => page.getByRole("radiogroup", { name: "연습할 안내문 고르기" });

export const main = ["생활문해 교실 신청 안내", "날짜가 분명하지 않은 안내", "계좌·인증 정보를 묻는 의심 안내"];

export async function open(page: Page, fake = true) {
  if (fake) await page.clock.install();
  await page.goto("/");
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
}

export async function openPhoto(page: Page) {
  await page.getByRole("button", { name: /^사진으로 확인하기/ }).click();
}

export async function openText(page: Page) {
  await page.getByRole("button", { name: /^글자로 확인하기/ }).click();
}

export async function openPracticeMenu(page: Page) {
  const details = page.locator("details", { hasText: "처음이신가요?" });
  if (!(await details.evaluate((el: HTMLDetailsElement) => el.open))) {
    await details.locator("summary").click();
  }
}

/** Pick an example on the input screen; failure drills live behind a disclosure. */
export async function pick(page: Page, label: string) {
  if (!main.includes(label)) {
    const drills = page.locator("details", { hasText: "문제가 생겼을 때도 연습해 보기" });
    if (!(await drills.evaluate((el: HTMLDetailsElement) => el.open))) await drills.locator("summary").click();
  }
  await radio(page, label).check();
}

export async function example(page: Page, label = main[0]) {
  await openPracticeMenu(page);
  await click(page, "연습 시작하기");
  await pick(page, label);
}

export async function submit(page: Page) {
  await click(page, "이 안내문으로 확인하기");
}

/** Open the "더 궁금해요" disclosure on the result screens. */
export async function more(page: Page) {
  const details = page.locator("details", { hasText: "더 궁금해요" });
  if (!(await details.evaluate((el: HTMLDetailsElement) => el.open))) await details.locator("summary").click();
}

export async function finish(page: Page) {
  await click(page, "안내문 확인 마치기");
  await click(page, "처음으로 돌아가기");
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
}

export async function noResult(page: Page) {
  await expect(page.getByRole("region", { name: "세 줄 요약" })).toHaveCount(0);
  await expect(page.getByText("쉽게 정리했어요")).toHaveCount(0);
  await expect(page.getByText("안내문에서 찾기")).toHaveCount(0);
}
